-- ============================================================================
-- Our Eden — Phase 0 Foundation
-- Multi-tenant family workspaces, membership & roles, invitations, settings,
-- audit trail, subscription/entitlement catalog, AI consent & usage metering.
--
-- Security model (see docs/SECURITY_AND_PRIVACY.md):
--   * Every tenant-owned row carries family_id and is protected by RLS.
--   * Membership checks run in SECURITY DEFINER helpers with an empty
--     search_path so policies cannot recurse or be hijacked.
--   * Privileged mutations (membership, invitations, roles) are only possible
--     through audited RPCs; clients have no direct INSERT/UPDATE/DELETE grants.
--   * The anon role has no access to any tenant table.
-- ============================================================================

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
create type public.family_role as enum ('owner', 'parent', 'guardian', 'adult', 'teen', 'child');
create type public.member_status as enum ('active', 'removed');
create type public.lifecycle_stage as enum (
  'preparing', 'engaged', 'newly_married', 'married', 'young_children',
  'teenagers', 'blended', 'established', 'legacy'
);
create type public.minor_contact_policy as enum (
  'trusted_adults_only',        -- minors may only start chats with owner/parent/guardian
  'trusted_adults_and_minors',  -- ...plus siblings/other minors (default)
  'whole_family'                -- any active family member
);

-- ---------------------------------------------------------------------------
-- Generic helpers
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- Tenant rows must never be moved between families.
create or replace function public.forbid_family_change()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.family_id is distinct from old.family_id then
    raise exception 'family_id is immutable' using errcode = '42501';
  end if;
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Profiles (one per auth user). Minimal by design: no birthdate, no phone.
-- ---------------------------------------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text not null default '' check (char_length(display_name) <= 80),
  avatar_path   text check (avatar_path is null or char_length(avatar_path) <= 512),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(left(new.raw_user_meta_data ->> 'display_name', 80), ''))
  on conflict (id) do nothing;
  insert into public.privacy_settings (user_id) values (new.id) on conflict do nothing;
  return new;
end $$;

-- Per-user privacy preferences (read receipts / typing indicators).
create table public.privacy_settings (
  user_id               uuid primary key references auth.users (id) on delete cascade,
  share_read_receipts   boolean not null default true,
  share_typing          boolean not null default true,
  updated_at            timestamptz not null default now()
);
create trigger privacy_settings_touch before update on public.privacy_settings
  for each row execute function public.touch_updated_at();

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Families (tenants) and membership
-- ---------------------------------------------------------------------------
create table public.families (
  id               uuid primary key default gen_random_uuid(),
  name             text not null check (char_length(btrim(name)) between 1 and 80),
  lifecycle_stage  public.lifecycle_stage,
  timezone         text not null default 'UTC' check (char_length(timezone) <= 64),
  created_by       uuid references auth.users (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create trigger families_touch before update on public.families
  for each row execute function public.touch_updated_at();

create table public.family_members (
  id                  uuid primary key default gen_random_uuid(),
  family_id           uuid not null references public.families (id) on delete cascade,
  user_id             uuid not null references auth.users (id) on delete cascade,
  role                public.family_role not null,
  relationship_label  text check (relationship_label is null or char_length(relationship_label) <= 40),
  status              public.member_status not null default 'active',
  invited_by          uuid references auth.users (id) on delete set null,
  joined_at           timestamptz not null default now(),
  removed_at          timestamptz,
  unique (family_id, user_id)
);
create index family_members_user_idx on public.family_members (user_id) where status = 'active';
create unique index family_members_one_owner on public.family_members (family_id)
  where role = 'owner' and status = 'active';

-- ---- Authorization helpers (used by every RLS policy) ----------------------
create or replace function public.family_role_of(fid uuid)
returns public.family_role language sql stable security definer set search_path = '' as $$
  select m.role from public.family_members m
  where m.family_id = fid and m.user_id = (select auth.uid()) and m.status = 'active'
$$;

create or replace function public.is_family_member(fid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.family_members m
    where m.family_id = fid and m.user_id = (select auth.uid()) and m.status = 'active'
  )
$$;

-- Admins manage membership, invitations and family settings.
create or replace function public.is_family_admin(fid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce(public.family_role_of(fid) in ('owner', 'parent'), false)
$$;

create or replace function public.is_trusted_adult_role(r public.family_role)
returns boolean language sql immutable set search_path = '' as $$
  select r in ('owner', 'parent', 'guardian')
$$;

create or replace function public.is_minor_role(r public.family_role)
returns boolean language sql immutable set search_path = '' as $$
  select r in ('teen', 'child')
$$;

create or replace function public.member_role(fid uuid, uid uuid)
returns public.family_role language sql stable security definer set search_path = '' as $$
  select m.role from public.family_members m
  where m.family_id = fid and m.user_id = uid and m.status = 'active'
$$;

create or replace function public.shares_family_with(other uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.family_members a
    join public.family_members b on b.family_id = a.family_id
    where a.user_id = (select auth.uid()) and a.status = 'active'
      and b.user_id = other and b.status = 'active'
  )
$$;

-- ---------------------------------------------------------------------------
-- Family settings, vision & values
-- ---------------------------------------------------------------------------
create table public.family_settings (
  family_id              uuid primary key references public.families (id) on delete cascade,
  enabled_modules        text[] not null default array['chat','calendar','tasks','goals','prayer','bible'],
  minor_contact_policy   public.minor_contact_policy not null default 'trusted_adults_and_minors',
  help_prompts           text[] not null default array[
                           'I need help.',
                           'I feel uncomfortable.',
                           'Please call me.',
                           'Please come and get me.',
                           'I want to tell you something privately.',
                           'I''m not feeling safe.'],
  ai_enabled             boolean not null default false,   -- family-level AI switch, off by default
  quiet_hours_start      time,
  quiet_hours_end        time,
  updated_at             timestamptz not null default now(),
  check (cardinality(help_prompts) <= 12)
);
create trigger family_settings_touch before update on public.family_settings
  for each row execute function public.touch_updated_at();

create table public.family_vision (
  family_id     uuid primary key references public.families (id) on delete cascade,
  vision        text check (char_length(vision) <= 2000),
  mission       text check (char_length(mission) <= 2000),
  core_values   text[] not null default '{}',
  scriptures    text[] not null default '{}',
  commitments   text[] not null default '{}',
  updated_at    timestamptz not null default now()
);
create trigger family_vision_touch before update on public.family_vision
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Invitations (token is returned once; only its SHA-256 hash is stored)
-- ---------------------------------------------------------------------------
create table public.family_invitations (
  id                  uuid primary key default gen_random_uuid(),
  family_id           uuid not null references public.families (id) on delete cascade,
  email               text not null check (email = lower(email) and char_length(email) <= 320),
  role                public.family_role not null check (role <> 'owner'),
  relationship_label  text check (relationship_label is null or char_length(relationship_label) <= 40),
  token_hash          text not null unique,
  invited_by          uuid references auth.users (id) on delete set null,
  created_at          timestamptz not null default now(),
  expires_at          timestamptz not null default now() + interval '7 days',
  accepted_at         timestamptz,
  accepted_by         uuid references auth.users (id) on delete set null,
  revoked_at          timestamptz
);
create index family_invitations_family_idx on public.family_invitations (family_id);

-- ---------------------------------------------------------------------------
-- Audit trail (append-only; never stores private content)
-- ---------------------------------------------------------------------------
create table public.audit_events (
  id           bigint generated always as identity primary key,
  family_id    uuid references public.families (id) on delete cascade,
  actor_id     uuid references auth.users (id) on delete set null,
  action       text not null check (char_length(action) <= 80),
  target_type  text check (char_length(target_type) <= 40),
  target_id    uuid,
  metadata     jsonb not null default '{}'::jsonb,
  created_at   timestamptz not null default now()
);
create index audit_events_family_idx on public.audit_events (family_id, created_at desc);

create or replace function public.log_audit(
  p_family uuid, p_action text, p_target_type text default null,
  p_target_id uuid default null, p_metadata jsonb default '{}'::jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into public.audit_events (family_id, actor_id, action, target_type, target_id, metadata)
  values (p_family, (select auth.uid()), p_action, p_target_type, p_target_id, coalesce(p_metadata, '{}'::jsonb));
$$;

-- ---------------------------------------------------------------------------
-- Commercial catalog: plans & entitlements are data, never hardcoded.
-- Pricing lives with the payment provider, not in this schema.
-- ---------------------------------------------------------------------------
create table public.plans (
  id           text primary key check (id ~ '^[a-z0-9_]{2,32}$'),
  name         text not null,
  description  text,
  is_active    boolean not null default true,
  sort_order   int not null default 0
);

create table public.plan_entitlements (
  plan_id  text not null references public.plans (id) on delete cascade,
  key      text not null check (key ~ '^[a-z0-9_.]{2,64}$'),
  value    jsonb not null,
  primary key (plan_id, key)
);

create table public.family_subscriptions (
  family_id                  uuid primary key references public.families (id) on delete cascade,
  plan_id                    text not null references public.plans (id),
  status                     text not null default 'active'
                               check (status in ('active','trialing','past_due','grace','canceled')),
  provider                   text,
  provider_customer_ref      text,
  provider_subscription_ref  text,
  current_period_end         timestamptz,
  grace_until                timestamptz,
  updated_at                 timestamptz not null default now()
);
create trigger family_subscriptions_touch before update on public.family_subscriptions
  for each row execute function public.touch_updated_at();

-- Webhook idempotency ledger (service role only).
create table public.billing_events (
  id                 bigint generated always as identity primary key,
  provider           text not null,
  provider_event_id  text not null,
  event_type         text not null,
  family_id          uuid references public.families (id) on delete set null,
  received_at        timestamptz not null default now(),
  processed_at       timestamptz,
  unique (provider, provider_event_id)
);

insert into public.plans (id, name, description, sort_order) values
  ('free', 'Eden Free', 'A private family home with the essentials.', 0),
  ('plus', 'Eden Plus', 'Expanded planning, study, memories and Eden AI.', 1);

insert into public.plan_entitlements (plan_id, key, value) values
  ('free', 'max_members',          '8'),
  ('free', 'storage_mb',           '1024'),
  ('free', 'max_upload_mb',        '25'),
  ('free', 'ai_monthly_requests',  '0'),
  ('free', 'bible.compare',        'false'),
  ('free', 'memories.timeline',    'false'),
  ('plus', 'max_members',          '20'),
  ('plus', 'storage_mb',           '51200'),
  ('plus', 'max_upload_mb',        '200'),
  ('plus', 'ai_monthly_requests',  '300'),
  ('plus', 'bible.compare',        'true'),
  ('plus', 'memories.timeline',    'true');

-- Effective entitlement for a family: lapsed/canceled subscriptions fall back to free.
create or replace function public.family_entitlement(fid uuid, p_key text)
returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select e.value
       from public.family_subscriptions s
       join public.plan_entitlements e on e.plan_id = s.plan_id and e.key = p_key
      where s.family_id = fid
        and (s.status in ('active', 'trialing')
             or (s.status in ('grace', 'past_due') and coalesce(s.grace_until, now()) >= now()))),
    (select e.value from public.plan_entitlements e where e.plan_id = 'free' and e.key = p_key)
  )
$$;

-- ---------------------------------------------------------------------------
-- Eden AI: explicit consent + metering. No prompt/response content is stored.
-- ---------------------------------------------------------------------------
create table public.ai_preferences (
  family_id         uuid not null references public.families (id) on delete cascade,
  user_id           uuid not null references auth.users (id) on delete cascade,
  ai_enabled        boolean not null default false,
  allowed_contexts  text[] not null default '{}'
                      check (allowed_contexts <@ array['calendar','tasks','goals','meals','routines','preferences']),
  consented_at      timestamptz,
  updated_at        timestamptz not null default now(),
  primary key (family_id, user_id)
);
create trigger ai_preferences_touch before update on public.ai_preferences
  for each row execute function public.touch_updated_at();

create table public.ai_usage (
  id                bigint generated always as identity primary key,
  family_id         uuid not null references public.families (id) on delete cascade,
  user_id           uuid references auth.users (id) on delete set null,
  feature           text not null check (char_length(feature) <= 40),
  model             text not null check (char_length(model) <= 80),
  input_tokens      int not null default 0 check (input_tokens >= 0),
  output_tokens     int not null default 0 check (output_tokens >= 0),
  est_cost_micros   bigint not null default 0 check (est_cost_micros >= 0),
  outcome           text not null default 'ok' check (outcome in ('ok','error','blocked','cached')),
  created_at        timestamptz not null default now()
);
create index ai_usage_family_month_idx on public.ai_usage (family_id, created_at desc);

-- Family-wide request count for quota enforcement (members only; returns a number, never content).
create or replace function public.ai_requests_this_month(fid uuid)
returns int language sql stable security definer set search_path = '' as $$
  select case when public.is_family_member(fid) then
    (select count(*)::int from public.ai_usage u
      where u.family_id = fid and u.outcome in ('ok', 'cached')
        and u.created_at >= date_trunc('month', now()))
  end
$$;

create table public.notification_preferences (
  family_id          uuid not null references public.families (id) on delete cascade,
  user_id            uuid not null references auth.users (id) on delete cascade,
  categories         jsonb not null default
                       '{"messages":true,"events":true,"tasks":true,"goals":true,"prayer":true,"bible":true,"meetings":true}'::jsonb,
  quiet_hours_start  time,
  quiet_hours_end    time,
  updated_at         timestamptz not null default now(),
  primary key (family_id, user_id)
);
create trigger notification_preferences_touch before update on public.notification_preferences
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Row-Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles                  enable row level security;
alter table public.privacy_settings          enable row level security;
alter table public.families                  enable row level security;
alter table public.family_members            enable row level security;
alter table public.family_settings           enable row level security;
alter table public.family_vision             enable row level security;
alter table public.family_invitations        enable row level security;
alter table public.audit_events              enable row level security;
alter table public.plans                     enable row level security;
alter table public.plan_entitlements         enable row level security;
alter table public.family_subscriptions      enable row level security;
alter table public.billing_events            enable row level security;
alter table public.ai_preferences            enable row level security;
alter table public.ai_usage                  enable row level security;
alter table public.notification_preferences  enable row level security;

create policy profiles_select on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.shares_family_with(id));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy privacy_own on public.privacy_settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy families_select on public.families for select to authenticated
  using (public.is_family_member(id));
create policy families_update on public.families for update to authenticated
  using (public.is_family_admin(id)) with check (public.is_family_admin(id));

create policy members_select on public.family_members for select to authenticated
  using (public.is_family_member(family_id));

create policy settings_select on public.family_settings for select to authenticated
  using (public.is_family_member(family_id));
create policy settings_update on public.family_settings for update to authenticated
  using (public.is_family_admin(family_id)) with check (public.is_family_admin(family_id));

create policy vision_select on public.family_vision for select to authenticated
  using (public.is_family_member(family_id));
create policy vision_update on public.family_vision for update to authenticated
  using (public.is_family_admin(family_id)) with check (public.is_family_admin(family_id));

create policy invitations_admin_select on public.family_invitations for select to authenticated
  using (public.is_family_admin(family_id));

create policy audit_select on public.audit_events for select to authenticated
  using ((family_id is not null and public.is_family_admin(family_id)) or actor_id = (select auth.uid()));

create policy plans_select on public.plans for select to authenticated using (is_active);
create policy plan_entitlements_select on public.plan_entitlements for select to authenticated using (true);

create policy subscriptions_select on public.family_subscriptions for select to authenticated
  using (public.is_family_member(family_id));

create policy ai_prefs_own on public.ai_preferences for all to authenticated
  using (user_id = (select auth.uid()) and public.is_family_member(family_id))
  with check (user_id = (select auth.uid()) and public.is_family_member(family_id));

create policy ai_usage_select on public.ai_usage for select to authenticated
  using (user_id = (select auth.uid()) or public.is_family_admin(family_id));

create policy notif_prefs_own on public.notification_preferences for all to authenticated
  using (user_id = (select auth.uid()) and public.is_family_member(family_id))
  with check (user_id = (select auth.uid()) and public.is_family_member(family_id));

create trigger family_settings_family_lock before update on public.family_settings
  for each row execute function public.forbid_family_change();
create trigger ai_preferences_family_lock before update on public.ai_preferences
  for each row execute function public.forbid_family_change();
create trigger notification_preferences_family_lock before update on public.notification_preferences
  for each row execute function public.forbid_family_change();

-- ---------------------------------------------------------------------------
-- Grants: explicit, least privilege. (Supabase grants ALL by default; undo it.)
-- ---------------------------------------------------------------------------
revoke all on table
  public.profiles, public.privacy_settings, public.families, public.family_members,
  public.family_settings, public.family_vision, public.family_invitations, public.audit_events,
  public.plans, public.plan_entitlements, public.family_subscriptions, public.billing_events,
  public.ai_preferences, public.ai_usage, public.notification_preferences
from anon, authenticated;

grant select on public.profiles, public.families, public.family_members, public.family_settings,
  public.family_vision, public.family_invitations, public.audit_events, public.plans,
  public.plan_entitlements, public.family_subscriptions, public.ai_usage to authenticated;
grant update (display_name, avatar_path) on public.profiles to authenticated;
grant update (name, lifecycle_stage, timezone) on public.families to authenticated;
grant update (enabled_modules, minor_contact_policy, help_prompts, ai_enabled,
              quiet_hours_start, quiet_hours_end) on public.family_settings to authenticated;
grant update (vision, mission, core_values, scriptures, commitments) on public.family_vision to authenticated;
grant select, insert, update on public.privacy_settings, public.ai_preferences,
  public.notification_preferences to authenticated;
-- billing_events: no client grants at all (service role only).

revoke execute on function public.log_audit(uuid, text, text, uuid, jsonb) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.ai_requests_this_month(uuid) from public, anon;
grant execute on function public.ai_requests_this_month(uuid) to authenticated;
