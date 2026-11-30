-- ============================================================================
-- Our Eden — Family workspace RPCs
-- The only way to create families or change membership. Each function
-- re-verifies the caller server-side and writes an audit event.
-- ============================================================================

create or replace function public.require_uid()
returns uuid language plpgsql stable set search_path = '' as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'authentication required' using errcode = '42501';
  end if;
  return uid;
end $$;

-- ---------------------------------------------------------------------------
-- create_family: caller becomes owner; settings, vision, free plan and the
-- family group conversation are provisioned atomically.
-- (The conversation tables are created in the next migration; plpgsql resolves
-- them at call time.)
-- ---------------------------------------------------------------------------
create or replace function public.create_family(
  p_name text,
  p_stage public.lifecycle_stage default null,
  p_timezone text default 'UTC',
  p_modules text[] default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_uid();
  fid uuid;
  conv uuid;
begin
  if (select count(*) from public.family_members
       where user_id = uid and role = 'owner' and status = 'active') >= 5 then
    raise exception 'family creation limit reached' using errcode = '54000';
  end if;

  insert into public.families (name, lifecycle_stage, timezone, created_by)
  values (btrim(p_name), p_stage, coalesce(nullif(p_timezone, ''), 'UTC'), uid)
  returning id into fid;

  insert into public.family_members (family_id, user_id, role) values (fid, uid, 'owner');

  insert into public.family_settings (family_id, enabled_modules)
  values (fid, coalesce(p_modules, array['chat','calendar','tasks','goals','prayer','bible']));

  insert into public.family_vision (family_id) values (fid);
  insert into public.family_subscriptions (family_id, plan_id, status) values (fid, 'free', 'active');

  insert into public.conversations (family_id, kind, title, created_by)
  values (fid, 'family', 'Family', uid) returning id into conv;
  insert into public.conversation_members (conversation_id, family_id, user_id) values (conv, fid, uid);

  perform public.log_audit(fid, 'family.created', 'family', fid);
  return fid;
end $$;

-- ---------------------------------------------------------------------------
-- Invitations
-- ---------------------------------------------------------------------------
create or replace function public.create_invitation(
  p_family uuid, p_email text, p_role public.family_role, p_label text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_uid();
  token text;
  email_norm text := lower(btrim(p_email));
  max_members int;
  committed int;
  inv_id uuid;
begin
  if not public.is_family_admin(p_family) then
    raise exception 'only family admins can invite' using errcode = '42501';
  end if;
  if p_role = 'owner' then
    raise exception 'cannot invite an owner' using errcode = '22023';
  end if;
  if email_norm !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'invalid email' using errcode = '22023';
  end if;

  max_members := coalesce((public.family_entitlement(p_family, 'max_members'))::text::int, 8);
  select (select count(*) from public.family_members where family_id = p_family and status = 'active')
       + (select count(*) from public.family_invitations
           where family_id = p_family and accepted_at is null and revoked_at is null and expires_at > now())
    into committed;
  if committed >= max_members then
    raise exception 'member limit reached for this plan' using errcode = '54000';
  end if;

  -- Supersede any pending invite for the same address.
  update public.family_invitations set revoked_at = now()
   where family_id = p_family and email = email_norm and accepted_at is null and revoked_at is null;

  token := encode(extensions.gen_random_bytes(32), 'hex');
  insert into public.family_invitations (family_id, email, role, relationship_label, token_hash, invited_by)
  values (p_family, email_norm, p_role, nullif(btrim(p_label), ''),
          encode(extensions.digest(token, 'sha256'), 'hex'), uid)
  returning id into inv_id;

  perform public.log_audit(p_family, 'invitation.created', 'invitation', inv_id,
                           jsonb_build_object('role', p_role));
  return token;
end $$;

create or replace function public.revoke_invitation(p_invitation uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare fid uuid;
begin
  perform public.require_uid();
  select family_id into fid from public.family_invitations where id = p_invitation;
  if fid is null or not public.is_family_admin(fid) then
    raise exception 'not permitted' using errcode = '42501';
  end if;
  update public.family_invitations set revoked_at = now()
   where id = p_invitation and accepted_at is null and revoked_at is null;
  perform public.log_audit(fid, 'invitation.revoked', 'invitation', p_invitation);
end $$;

-- Shows the invitee which family they are joining, without exposing anything else.
create or replace function public.preview_invitation(p_token text)
returns table (family_name text, role public.family_role, expired boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.require_uid();
  return query
    select f.name, i.role, (i.expires_at <= now() or i.revoked_at is not null or i.accepted_at is not null)
      from public.family_invitations i
      join public.families f on f.id = i.family_id
     where i.token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
       and i.email = (select lower(u.email) from auth.users u where u.id = (select auth.uid()));
end $$;

-- The accepting account's verified email must match the invited address, so a
-- leaked or forwarded link cannot be used by a stranger.
create or replace function public.accept_invitation(p_token text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_uid();
  inv public.family_invitations;
  my_email text;
  conv uuid;
begin
  select lower(email) into my_email from auth.users where id = uid;
  select * into inv from public.family_invitations
   where token_hash = encode(extensions.digest(p_token, 'sha256'), 'hex')
   for update;

  if inv.id is null or inv.revoked_at is not null or inv.accepted_at is not null or inv.expires_at <= now() then
    raise exception 'invitation is invalid or expired' using errcode = '22023';
  end if;
  if inv.email is distinct from my_email then
    raise exception 'invitation was issued to a different email address' using errcode = '42501';
  end if;

  insert into public.family_members (family_id, user_id, role, relationship_label, invited_by)
  values (inv.family_id, uid, inv.role, inv.relationship_label, inv.invited_by)
  on conflict (family_id, user_id) do update
     set status = 'active', role = excluded.role, relationship_label = excluded.relationship_label,
         removed_at = null, joined_at = now()
   where public.family_members.status = 'removed';

  update public.family_invitations set accepted_at = now(), accepted_by = uid where id = inv.id;

  select id into conv from public.conversations where family_id = inv.family_id and kind = 'family' limit 1;
  if conv is not null then
    insert into public.conversation_members (conversation_id, family_id, user_id)
    values (conv, inv.family_id, uid) on conflict do nothing;
  end if;

  perform public.log_audit(inv.family_id, 'member.joined', 'user', uid, jsonb_build_object('role', inv.role));
  return inv.family_id;
end $$;

-- ---------------------------------------------------------------------------
-- Role changes & removal
-- ---------------------------------------------------------------------------
create or replace function public.update_member_role(p_family uuid, p_user uuid, p_role public.family_role)
returns void language plpgsql security definer set search_path = '' as $$
declare current_role_ public.family_role;
begin
  perform public.require_uid();
  if not public.is_family_admin(p_family) then
    raise exception 'only family admins can change roles' using errcode = '42501';
  end if;
  if p_role = 'owner' then
    raise exception 'use transfer_ownership to change the owner' using errcode = '22023';
  end if;
  current_role_ := public.member_role(p_family, p_user);
  if current_role_ is null then
    raise exception 'not a member' using errcode = '22023';
  end if;
  if current_role_ = 'owner' then
    raise exception 'the owner''s role cannot be changed' using errcode = '42501';
  end if;
  update public.family_members set role = p_role
   where family_id = p_family and user_id = p_user and status = 'active';
  perform public.log_audit(p_family, 'member.role_changed', 'user', p_user,
                           jsonb_build_object('from', current_role_, 'to', p_role));
end $$;

create or replace function public.transfer_ownership(p_family uuid, p_new_owner uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare uid uuid := public.require_uid();
begin
  if public.family_role_of(p_family) is distinct from 'owner' then
    raise exception 'only the owner can transfer ownership' using errcode = '42501';
  end if;
  if public.member_role(p_family, p_new_owner) is null or public.is_minor_role(public.member_role(p_family, p_new_owner)) then
    raise exception 'new owner must be an adult member' using errcode = '22023';
  end if;
  update public.family_members set role = 'parent' where family_id = p_family and user_id = uid;
  update public.family_members set role = 'owner' where family_id = p_family and user_id = p_new_owner;
  perform public.log_audit(p_family, 'family.ownership_transferred', 'user', p_new_owner);
end $$;

-- Admins may remove others; any member may leave. Owners must transfer first.
create or replace function public.remove_member(p_family uuid, p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_uid();
  target_role public.family_role := public.member_role(p_family, p_user);
begin
  if target_role is null then
    raise exception 'not a member' using errcode = '22023';
  end if;
  if p_user <> uid and not public.is_family_admin(p_family) then
    raise exception 'not permitted' using errcode = '42501';
  end if;
  if target_role = 'owner' then
    raise exception 'transfer ownership before the owner leaves' using errcode = '42501';
  end if;

  update public.family_members set status = 'removed', removed_at = now()
   where family_id = p_family and user_id = p_user;
  -- Access is already revoked by is_family_member(); also drop chat seats.
  delete from public.conversation_members where family_id = p_family and user_id = p_user;
  delete from public.ai_preferences where family_id = p_family and user_id = p_user;

  perform public.log_audit(p_family, case when p_user = uid then 'member.left' else 'member.removed' end,
                           'user', p_user);
end $$;

-- Permanently deletes a family workspace and all of its rows (cascade).
-- Storage objects are purged by the server-side deletion route.
create or replace function public.delete_family(p_family uuid, p_confirm_name text)
returns void language plpgsql security definer set search_path = '' as $$
declare fname text;
begin
  perform public.require_uid();
  if public.family_role_of(p_family) is distinct from 'owner' then
    raise exception 'only the owner can delete the family' using errcode = '42501';
  end if;
  select name into fname from public.families where id = p_family;
  if fname is distinct from btrim(p_confirm_name) then
    raise exception 'confirmation name does not match' using errcode = '22023';
  end if;
  -- Audit row survives with family_id null so security history is retained.
  insert into public.audit_events (family_id, actor_id, action, target_type, target_id)
  values (null, (select auth.uid()), 'family.deleted', 'family', p_family);
  delete from public.families where id = p_family;
end $$;

revoke execute on function public.create_family(text, public.lifecycle_stage, text, text[]) from public, anon;
revoke execute on function public.create_invitation(uuid, text, public.family_role, text) from public, anon;
revoke execute on function public.revoke_invitation(uuid) from public, anon;
revoke execute on function public.preview_invitation(text) from public, anon;
revoke execute on function public.accept_invitation(text) from public, anon;
revoke execute on function public.update_member_role(uuid, uuid, public.family_role) from public, anon;
revoke execute on function public.transfer_ownership(uuid, uuid) from public, anon;
revoke execute on function public.remove_member(uuid, uuid) from public, anon;
revoke execute on function public.delete_family(uuid, text) from public, anon;
grant execute on function
  public.create_family(text, public.lifecycle_stage, text, text[]),
  public.create_invitation(uuid, text, public.family_role, text),
  public.revoke_invitation(uuid),
  public.preview_invitation(text),
  public.accept_invitation(text),
  public.update_member_role(uuid, uuid, public.family_role),
  public.transfer_ownership(uuid, uuid),
  public.remove_member(uuid, uuid),
  public.delete_family(uuid, text)
to authenticated;
