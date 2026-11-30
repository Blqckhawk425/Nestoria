-- ============================================================================
-- Our Eden — Phase 1 Family Core
-- Family-only messaging (with child-safety rules), calendar & weekend planning,
-- tasks, goals, prayers and in-app notifications.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Messaging
-- ---------------------------------------------------------------------------
create table public.conversations (
  id          uuid primary key default gen_random_uuid(),
  family_id   uuid not null references public.families (id) on delete cascade,
  kind        text not null check (kind in ('family', 'direct', 'group')),
  title       text check (title is null or char_length(title) <= 80),
  direct_key  text,  -- sorted "uidA:uidB" for de-duplicating direct chats
  created_by  uuid references auth.users (id) on delete set null,
  created_at  timestamptz not null default now(),
  last_message_at timestamptz,
  unique (family_id, direct_key)
);
create unique index conversations_one_family_chat on public.conversations (family_id) where kind = 'family';

create table public.conversation_members (
  conversation_id  uuid not null references public.conversations (id) on delete cascade,
  family_id        uuid not null references public.families (id) on delete cascade,
  user_id          uuid not null references auth.users (id) on delete cascade,
  muted            boolean not null default false,
  last_read_at     timestamptz,
  joined_at        timestamptz not null default now(),
  primary key (conversation_id, user_id)
);
create index conversation_members_user_idx on public.conversation_members (user_id);

create or replace function public.is_conversation_member(cid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
      from public.conversation_members cm
      join public.family_members fm on fm.family_id = cm.family_id and fm.user_id = cm.user_id
     where cm.conversation_id = cid and cm.user_id = (select auth.uid()) and fm.status = 'active'
  )
$$;

create table public.events (
  id               uuid primary key default gen_random_uuid(),
  family_id        uuid not null references public.families (id) on delete cascade,
  title            text not null check (char_length(btrim(title)) between 1 and 140),
  description      text check (char_length(description) <= 4000),
  location         text check (char_length(location) <= 300),
  category         text check (char_length(category) <= 40),
  starts_at        timestamptz not null,
  ends_at          timestamptz,
  all_day          boolean not null default false,
  recurrence_rule  text check (recurrence_rule is null or recurrence_rule ~ '^FREQ=(DAILY|WEEKLY|MONTHLY|YEARLY)(;[A-Z]+=[A-Z0-9,+-]+)*$'),
  visibility       text not null default 'family' check (visibility in ('family', 'private')),
  created_by       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  check (ends_at is null or ends_at >= starts_at)
);
create index events_family_time_idx on public.events (family_id, starts_at);

create table public.tasks (
  id               uuid primary key default gen_random_uuid(),
  family_id        uuid not null references public.families (id) on delete cascade,
  title            text not null check (char_length(btrim(title)) between 1 and 200),
  notes            text check (char_length(notes) <= 4000),
  category         text check (char_length(category) <= 40),
  priority         text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  status           text not null default 'todo' check (status in ('todo', 'done')),
  due_at           timestamptz,
  recurrence_rule  text check (recurrence_rule is null or recurrence_rule ~ '^FREQ=(DAILY|WEEKLY|MONTHLY|YEARLY)(;[A-Z]+=[A-Z0-9,+-]+)*$'),
  visibility       text not null default 'family' check (visibility in ('family', 'private')),
  checklist        jsonb not null default '[]'::jsonb check (jsonb_typeof(checklist) = 'array'),
  assigned_to      uuid references auth.users (id) on delete set null,
  created_by       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  completed_at     timestamptz,
  completed_by     uuid references auth.users (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index tasks_family_status_idx on public.tasks (family_id, status, due_at);

create table public.messages (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references public.conversations (id) on delete cascade,
  family_id        uuid not null references public.families (id) on delete cascade,
  sender_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind             text not null default 'text'
                     check (kind in ('text','image','video','audio','file','event','task','help','system')),
  body             text check (char_length(body) <= 8000),
  attachment_path  text check (attachment_path is null or char_length(attachment_path) <= 512),
  ref_event_id     uuid references public.events (id) on delete set null,
  ref_task_id      uuid references public.tasks (id) on delete set null,
  reply_to_id      uuid references public.messages (id) on delete set null,
  -- 0 = server-readable (encrypted at rest only). >0 reserved for E2EE envelopes.
  enc_version      smallint not null default 0,
  is_safeguarding  boolean not null default false,
  pinned_at        timestamptz,
  created_at       timestamptz not null default now(),
  edited_at        timestamptz,
  deleted_at       timestamptz
);
create index messages_conversation_time_idx on public.messages (conversation_id, created_at desc);

create table public.message_reactions (
  message_id  uuid not null references public.messages (id) on delete cascade,
  family_id   uuid not null references public.families (id) on delete cascade,
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  emoji       text not null check (char_length(emoji) between 1 and 16),
  created_at  timestamptz not null default now(),
  primary key (message_id, user_id, emoji)
);

-- Server-side integrity for messages: family is derived from the conversation,
-- references must stay inside the conversation/family, attachments must live
-- under the family's storage prefix.
create or replace function public.messages_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select c.family_id into new.family_id from public.conversations c where c.id = new.conversation_id;
  if new.reply_to_id is not null and not exists (
      select 1 from public.messages m where m.id = new.reply_to_id and m.conversation_id = new.conversation_id) then
    raise exception 'reply must reference a message in the same conversation' using errcode = '22023';
  end if;
  if new.ref_event_id is not null and not exists (
      select 1 from public.events e where e.id = new.ref_event_id and e.family_id = new.family_id) then
    raise exception 'event belongs to another family' using errcode = '42501';
  end if;
  if new.ref_task_id is not null and not exists (
      select 1 from public.tasks t where t.id = new.ref_task_id and t.family_id = new.family_id) then
    raise exception 'task belongs to another family' using errcode = '42501';
  end if;
  if new.attachment_path is not null
     and split_part(new.attachment_path, '/', 1) <> new.family_id::text then
    raise exception 'attachment outside family storage' using errcode = '42501';
  end if;
  new.created_at := now();
  new.edited_at := null;
  new.deleted_at := null;
  new.pinned_at := null;
  return new;
end $$;
create trigger messages_before_insert before insert on public.messages
  for each row execute function public.messages_before_insert();

-- Edits & deletions. Safeguarding (help) messages are immutable so that a
-- child's report is never silently altered or removed.
create or replace function public.messages_before_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.kind = 'help' or old.is_safeguarding then
    raise exception 'help messages cannot be edited or deleted' using errcode = '42501';
  end if;
  if old.deleted_at is not null then
    raise exception 'message already deleted' using errcode = '22023';
  end if;
  if new.deleted_at is not null then
    new.body := null;
    new.attachment_path := null;
    new.deleted_at := now();
  elsif new.body is distinct from old.body then
    new.edited_at := now();
  end if;
  return new;
end $$;
create trigger messages_before_update before update on public.messages
  for each row execute function public.messages_before_update();

create or replace function public.reactions_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select m.family_id into new.family_id from public.messages m where m.id = new.message_id;
  return new;
end $$;
create trigger reactions_before_insert before insert on public.message_reactions
  for each row execute function public.reactions_before_insert();

-- ---------------------------------------------------------------------------
-- Child-safety contact rules (who may start a chat with whom)
-- ---------------------------------------------------------------------------
create or replace function public.may_contact(fid uuid, a uuid, b uuid)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  ra public.family_role := public.member_role(fid, a);
  rb public.family_role := public.member_role(fid, b);
  pol public.minor_contact_policy;
begin
  if ra is null or rb is null or a = b then
    return false;
  end if;
  if not public.is_minor_role(ra) and not public.is_minor_role(rb) then
    return true;  -- adult <-> adult
  end if;
  if public.is_trusted_adult_role(ra) or public.is_trusted_adult_role(rb) then
    return true;  -- a minor can always reach (and be reached by) a trusted adult
  end if;
  select minor_contact_policy into pol from public.family_settings where family_id = fid;
  if pol = 'whole_family' then
    return true;
  end if;
  if pol = 'trusted_adults_and_minors' and public.is_minor_role(ra) and public.is_minor_role(rb) then
    return true;  -- siblings
  end if;
  return false;   -- e.g. a non-guardian adult and a child
end $$;

create or replace function public.get_or_create_direct_conversation(p_family uuid, p_other uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_uid();
  k text;
  cid uuid;
begin
  if not public.may_contact(p_family, uid, p_other) then
    raise exception 'you cannot start a conversation with this member' using errcode = '42501';
  end if;
  k := least(uid::text, p_other::text) || ':' || greatest(uid::text, p_other::text);
  select id into cid from public.conversations where family_id = p_family and direct_key = k;
  if cid is null then
    insert into public.conversations (family_id, kind, direct_key, created_by)
    values (p_family, 'direct', k, uid) returning id into cid;
    insert into public.conversation_members (conversation_id, family_id, user_id)
    values (cid, p_family, uid), (cid, p_family, p_other) on conflict do nothing;
  end if;
  return cid;
end $$;

create or replace function public.create_group_conversation(p_family uuid, p_title text, p_members uuid[])
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_uid();
  my_role public.family_role := public.family_role_of(p_family);
  cid uuid;
  m uuid;
begin
  if my_role is null or public.is_minor_role(my_role) then
    raise exception 'only adult members can create group chats' using errcode = '42501';
  end if;
  if cardinality(p_members) > 50 then
    raise exception 'too many members' using errcode = '22023';
  end if;
  foreach m in array p_members loop
    if m <> uid and not public.may_contact(p_family, uid, m) then
      raise exception 'one or more members cannot be added by you' using errcode = '42501';
    end if;
  end loop;
  insert into public.conversations (family_id, kind, title, created_by)
  values (p_family, 'group', nullif(btrim(p_title), ''), uid) returning id into cid;
  insert into public.conversation_members (conversation_id, family_id, user_id)
  select cid, p_family, x from unnest(array_append(p_members, uid)) as x
   where public.member_role(p_family, x) is not null
  on conflict do nothing;
  return cid;
end $$;

-- A member (typically a child) sends a configured help prompt to one or all
-- trusted adults. The message is flagged, immutable and high priority.
create or replace function public.send_help_message(
  p_family uuid, p_prompt text, p_note text default null, p_to uuid default null)
returns int language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := public.require_uid();
  recipient uuid;
  cid uuid;
  sent int := 0;
  body_text text;
begin
  if not public.is_family_member(p_family) then
    raise exception 'not a member' using errcode = '42501';
  end if;
  if char_length(coalesce(p_prompt, '')) not between 1 and 200 or char_length(coalesce(p_note, '')) > 2000 then
    raise exception 'invalid help message' using errcode = '22023';
  end if;
  if p_to is not null and not coalesce(public.is_trusted_adult_role(public.member_role(p_family, p_to)), false) then
    raise exception 'help can only be sent to a parent or guardian' using errcode = '42501';
  end if;
  body_text := btrim(p_prompt) || coalesce(E'\n\n' || nullif(btrim(p_note), ''), '');

  for recipient in
    select fm.user_id from public.family_members fm
     where fm.family_id = p_family and fm.status = 'active' and fm.user_id <> uid
       and public.is_trusted_adult_role(fm.role)
       and (p_to is null or fm.user_id = p_to)
  loop
    cid := public.get_or_create_direct_conversation(p_family, recipient);
    insert into public.messages (conversation_id, family_id, sender_id, kind, body, is_safeguarding)
    values (cid, p_family, uid, 'help', body_text, true);
    sent := sent + 1;
  end loop;

  if sent = 0 then
    raise exception 'no parent or guardian is available in this family' using errcode = '22023';
  end if;
  perform public.log_audit(p_family, 'safeguarding.help_sent', 'user', uid, jsonb_build_object('recipients', sent));
  return sent;
end $$;

create or replace function public.set_message_pinned(p_message uuid, p_pinned boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare cid uuid;
begin
  perform public.require_uid();
  select conversation_id into cid from public.messages where id = p_message;
  if cid is null or not public.is_conversation_member(cid) then
    raise exception 'not permitted' using errcode = '42501';
  end if;
  -- bypass the edit trigger only for the pin column
  update public.messages set pinned_at = case when p_pinned then now() end where id = p_message
     and kind <> 'help';
end $$;

-- Read receipts respect each member's privacy preference.
create or replace function public.conversation_read_states(p_conversation uuid)
returns table (user_id uuid, last_read_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select cm.user_id,
         case when cm.user_id = (select auth.uid()) or coalesce(ps.share_read_receipts, true)
              then cm.last_read_at end
    from public.conversation_members cm
    left join public.privacy_settings ps on ps.user_id = cm.user_id
   where cm.conversation_id = p_conversation and public.is_conversation_member(p_conversation)
$$;

-- ---------------------------------------------------------------------------
-- Calendar & weekend planning
-- ---------------------------------------------------------------------------
create table public.event_attendees (
  event_id    uuid not null references public.events (id) on delete cascade,
  family_id   uuid not null references public.families (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  rsvp        text not null default 'pending' check (rsvp in ('pending', 'yes', 'no', 'maybe')),
  primary key (event_id, user_id)
);

create or replace function public.can_view_event(eid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.events e
     where e.id = eid and public.is_family_member(e.family_id)
       and (e.visibility = 'family' or e.created_by = (select auth.uid())
            or exists (select 1 from public.event_attendees a where a.event_id = e.id and a.user_id = (select auth.uid())))
  )
$$;

create or replace function public.can_manage_event(eid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.events e
     where e.id = eid and public.is_family_member(e.family_id)
       and (e.created_by = (select auth.uid()) or (e.visibility = 'family' and public.is_family_admin(e.family_id)))
  )
$$;

create or replace function public.attendees_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select e.family_id into new.family_id from public.events e where e.id = new.event_id;
  if public.member_role(new.family_id, new.user_id) is null then
    raise exception 'attendee must be an active family member' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger attendees_before_insert before insert on public.event_attendees
  for each row execute function public.attendees_before_insert();

create table public.plan_ideas (
  id            uuid primary key default gen_random_uuid(),
  family_id     uuid not null references public.families (id) on delete cascade,
  title         text not null check (char_length(btrim(title)) between 1 and 140),
  notes         text check (char_length(notes) <= 2000),
  proposed_for  date,
  status        text not null default 'idea' check (status in ('idea', 'planned', 'declined')),
  event_id      uuid references public.events (id) on delete set null,
  created_by    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at    timestamptz not null default now()
);
create index plan_ideas_family_idx on public.plan_ideas (family_id, proposed_for);

create table public.plan_votes (
  idea_id    uuid not null references public.plan_ideas (id) on delete cascade,
  family_id  uuid not null references public.families (id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  value      smallint not null check (value in (-1, 1)),
  primary key (idea_id, user_id)
);

create or replace function public.votes_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select i.family_id into new.family_id from public.plan_ideas i where i.id = new.idea_id;
  return new;
end $$;
create trigger votes_before_insert before insert on public.plan_votes
  for each row execute function public.votes_before_insert();

-- ---------------------------------------------------------------------------
-- Tasks integrity: assignee must be a family member; completion stamping.
-- ---------------------------------------------------------------------------
create or replace function public.tasks_before_write()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.assigned_to is not null and public.member_role(new.family_id, new.assigned_to) is null then
    raise exception 'assignee must be an active family member' using errcode = '42501';
  end if;
  if new.status = 'done' and (tg_op = 'INSERT' or old.status <> 'done') then
    new.completed_at := now();
    new.completed_by := (select auth.uid());
  elsif new.status = 'todo' then
    new.completed_at := null;
    new.completed_by := null;
  end if;
  return new;
end $$;
create trigger tasks_before_write before insert or update on public.tasks
  for each row execute function public.tasks_before_write();

-- ---------------------------------------------------------------------------
-- Goals
-- ---------------------------------------------------------------------------
create table public.goals (
  id           uuid primary key default gen_random_uuid(),
  family_id    uuid not null references public.families (id) on delete cascade,
  title        text not null check (char_length(btrim(title)) between 1 and 200),
  description  text check (char_length(description) <= 4000),
  scope        text not null default 'family' check (scope in ('family', 'couple', 'individual')),
  horizon      text not null default 'monthly' check (horizon in ('weekly', 'monthly', 'annual', 'long_term')),
  target_date  date,
  progress     smallint not null default 0 check (progress between 0 and 100),
  status       text not null default 'active' check (status in ('active', 'achieved', 'paused', 'archived')),
  visibility   text not null default 'family' check (visibility in ('family', 'private')),
  created_by   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index goals_family_idx on public.goals (family_id, status);

create table public.goal_milestones (
  id          uuid primary key default gen_random_uuid(),
  goal_id     uuid not null references public.goals (id) on delete cascade,
  family_id   uuid not null references public.families (id) on delete cascade,
  title       text not null check (char_length(btrim(title)) between 1 and 200),
  done        boolean not null default false,
  due_date    date,
  sort_order  int not null default 0
);

create or replace function public.can_edit_goal(gid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.goals g
     where g.id = gid and public.is_family_member(g.family_id)
       and (g.created_by = (select auth.uid())
            or (g.visibility = 'family' and not public.is_minor_role(public.family_role_of(g.family_id))))
  )
$$;

create or replace function public.can_view_goal(gid uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.goals g
     where g.id = gid and public.is_family_member(g.family_id)
       and (g.visibility = 'family' or g.created_by = (select auth.uid()))
  )
$$;

create or replace function public.milestones_before_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  select g.family_id into new.family_id from public.goals g where g.id = new.goal_id;
  return new;
end $$;
create trigger milestones_before_insert before insert on public.goal_milestones
  for each row execute function public.milestones_before_insert();

-- ---------------------------------------------------------------------------
-- Prayers — private by default. Admins have NO special visibility.
-- ---------------------------------------------------------------------------
create table public.prayers (
  id           uuid primary key default gen_random_uuid(),
  family_id    uuid not null references public.families (id) on delete cascade,
  author_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title        text not null check (char_length(btrim(title)) between 1 and 200),
  body         text check (char_length(body) <= 8000),
  topic        text check (char_length(topic) <= 40),
  visibility   text not null default 'private' check (visibility in ('private', 'family', 'shared')),
  shared_with  uuid[] not null default '{}',
  status       text not null default 'praying' check (status in ('praying', 'answered')),
  answered_at  timestamptz,
  testimony    text check (char_length(testimony) <= 8000),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  check (cardinality(shared_with) <= 50)
);
create index prayers_family_idx on public.prayers (family_id, created_at desc);

create or replace function public.prayers_before_write()
returns trigger language plpgsql security definer set search_path = '' as $$
declare x uuid;
begin
  foreach x in array new.shared_with loop
    if public.member_role(new.family_id, x) is null then
      raise exception 'prayers can only be shared with family members' using errcode = '42501';
    end if;
  end loop;
  if new.status = 'answered' and new.answered_at is null then
    new.answered_at := now();
  elsif new.status = 'praying' then
    new.answered_at := null;
  end if;
  return new;
end $$;
create trigger prayers_before_write before insert or update on public.prayers
  for each row execute function public.prayers_before_write();

-- ---------------------------------------------------------------------------
-- Notifications (in-app). Titles never contain message or prayer content.
-- ---------------------------------------------------------------------------
create table public.notifications (
  id          uuid primary key default gen_random_uuid(),
  family_id   uuid not null references public.families (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  kind        text not null check (kind in ('message','help','event','task','goal','prayer','member','system')),
  title       text not null check (char_length(title) <= 140),
  ref_type    text,
  ref_id      uuid,
  priority    text not null default 'normal' check (priority in ('normal', 'high')),
  created_at  timestamptz not null default now(),
  read_at     timestamptz
);
create index notifications_user_idx on public.notifications (user_id, created_at desc) where read_at is null;

create or replace function public.messages_after_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare sender_name text;
begin
  update public.conversations set last_message_at = new.created_at where id = new.conversation_id;
  select coalesce(nullif(p.display_name, ''), 'A family member') into sender_name
    from public.profiles p where p.id = new.sender_id;
  insert into public.notifications (family_id, user_id, kind, title, ref_type, ref_id, priority)
  select new.family_id, cm.user_id,
         case when new.kind = 'help' then 'help' else 'message' end,
         case when new.kind = 'help' then coalesce(sender_name, 'A family member') || ' is asking for help'
              else 'New message from ' || coalesce(sender_name, 'a family member') end,
         'conversation', new.conversation_id,
         case when new.kind = 'help' then 'high' else 'normal' end
    from public.conversation_members cm
   where cm.conversation_id = new.conversation_id and cm.user_id <> new.sender_id
     and (not cm.muted or new.kind = 'help');   -- help always breaks through mute
  return null;
end $$;
create trigger messages_after_insert after insert on public.messages
  for each row execute function public.messages_after_insert();

create or replace function public.tasks_after_assign()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.assigned_to is not null and new.assigned_to <> (select auth.uid())
     and (tg_op = 'INSERT' or old.assigned_to is distinct from new.assigned_to) then
    insert into public.notifications (family_id, user_id, kind, title, ref_type, ref_id)
    values (new.family_id, new.assigned_to, 'task', 'A task was assigned to you', 'task', new.id);
  end if;
  return null;
end $$;
create trigger tasks_after_assign after insert or update of assigned_to on public.tasks
  for each row execute function public.tasks_after_assign();

-- ---------------------------------------------------------------------------
-- updated_at + immutable family_id
-- ---------------------------------------------------------------------------
create trigger events_touch  before update on public.events  for each row execute function public.touch_updated_at();
create trigger tasks_touch   before update on public.tasks   for each row execute function public.touch_updated_at();
create trigger goals_touch   before update on public.goals   for each row execute function public.touch_updated_at();
create trigger prayers_touch before update on public.prayers for each row execute function public.touch_updated_at();

do $$
declare t text;
begin
  foreach t in array array['conversations','conversation_members','messages','events','event_attendees',
                           'plan_ideas','tasks','goals','goal_milestones','prayers','notifications'] loop
    execute format('create trigger %I before update on public.%I for each row execute function public.forbid_family_change()',
                   t || '_family_lock', t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.conversations         enable row level security;
alter table public.conversation_members  enable row level security;
alter table public.messages              enable row level security;
alter table public.message_reactions     enable row level security;
alter table public.events                enable row level security;
alter table public.event_attendees       enable row level security;
alter table public.plan_ideas            enable row level security;
alter table public.plan_votes            enable row level security;
alter table public.tasks                 enable row level security;
alter table public.goals                 enable row level security;
alter table public.goal_milestones       enable row level security;
alter table public.prayers               enable row level security;
alter table public.notifications         enable row level security;

-- Conversations: visible only to their members (not to every family member).
create policy conversations_select on public.conversations for select to authenticated
  using (public.is_conversation_member(id));
create policy cm_select on public.conversation_members for select to authenticated
  using (public.is_conversation_member(conversation_id));
create policy cm_update_own on public.conversation_members for update to authenticated
  using (user_id = (select auth.uid()) and public.is_conversation_member(conversation_id)) with check (user_id = (select auth.uid()));

create policy messages_select on public.messages for select to authenticated
  using (public.is_conversation_member(conversation_id));
create policy messages_insert on public.messages for insert to authenticated
  with check (sender_id = (select auth.uid())
              and kind not in ('help', 'system')
              and is_safeguarding = false
              and public.is_conversation_member(conversation_id));
create policy messages_update_own on public.messages for update to authenticated
  using (sender_id = (select auth.uid()) and public.is_conversation_member(conversation_id))
  with check (sender_id = (select auth.uid()));

create policy reactions_select on public.message_reactions for select to authenticated
  using (exists (select 1 from public.messages m where m.id = message_id and public.is_conversation_member(m.conversation_id)));
create policy reactions_insert on public.message_reactions for insert to authenticated
  with check (user_id = (select auth.uid())
              and exists (select 1 from public.messages m where m.id = message_id and public.is_conversation_member(m.conversation_id)));
create policy reactions_delete on public.message_reactions for delete to authenticated
  using (user_id = (select auth.uid()));

create policy events_select on public.events for select to authenticated
  using (public.is_family_member(family_id)
         and (visibility = 'family' or created_by = (select auth.uid())
              or exists (select 1 from public.event_attendees a where a.event_id = events.id and a.user_id = (select auth.uid()))));
create policy events_insert on public.events for insert to authenticated
  with check (created_by = (select auth.uid()) and public.is_family_member(family_id));
create policy events_update on public.events for update to authenticated
  using (public.can_manage_event(id)) with check (public.is_family_member(family_id));
create policy events_delete on public.events for delete to authenticated
  using (public.can_manage_event(id));

create policy attendees_select on public.event_attendees for select to authenticated
  using (public.can_view_event(event_id));
create policy attendees_insert on public.event_attendees for insert to authenticated
  with check (public.can_manage_event(event_id));
create policy attendees_update_own on public.event_attendees for update to authenticated
  using (user_id = (select auth.uid()) and public.is_family_member(family_id)) with check (user_id = (select auth.uid()));
create policy attendees_delete on public.event_attendees for delete to authenticated
  using (public.can_manage_event(event_id));

create policy ideas_select on public.plan_ideas for select to authenticated
  using (public.is_family_member(family_id));
create policy ideas_insert on public.plan_ideas for insert to authenticated
  with check (created_by = (select auth.uid()) and public.is_family_member(family_id));
create policy ideas_update on public.plan_ideas for update to authenticated
  using (public.is_family_member(family_id) and (created_by = (select auth.uid()) or public.is_family_admin(family_id)))
  with check (public.is_family_member(family_id));
create policy ideas_delete on public.plan_ideas for delete to authenticated
  using (public.is_family_member(family_id) and (created_by = (select auth.uid()) or public.is_family_admin(family_id)));

create policy votes_select on public.plan_votes for select to authenticated
  using (public.is_family_member(family_id));
create policy votes_write on public.plan_votes for insert to authenticated
  with check (user_id = (select auth.uid())
              and exists (select 1 from public.plan_ideas i where i.id = idea_id and public.is_family_member(i.family_id)));
create policy votes_update on public.plan_votes for update to authenticated
  using (user_id = (select auth.uid()) and public.is_family_member(family_id))
  with check (user_id = (select auth.uid()));
create policy votes_delete on public.plan_votes for delete to authenticated
  using (user_id = (select auth.uid()) and public.is_family_member(family_id));

create policy tasks_select on public.tasks for select to authenticated
  using (public.is_family_member(family_id)
         and (visibility = 'family' or created_by = (select auth.uid()) or assigned_to = (select auth.uid())));
create policy tasks_insert on public.tasks for insert to authenticated
  with check (created_by = (select auth.uid()) and public.is_family_member(family_id));
create policy tasks_update on public.tasks for update to authenticated
  using (public.is_family_member(family_id)
         and (created_by = (select auth.uid()) or assigned_to = (select auth.uid())
              or (visibility = 'family' and public.is_family_admin(family_id))))
  with check (public.is_family_member(family_id));
create policy tasks_delete on public.tasks for delete to authenticated
  using (public.is_family_member(family_id)
         and (created_by = (select auth.uid()) or (visibility = 'family' and public.is_family_admin(family_id))));

create policy goals_select on public.goals for select to authenticated
  using (public.can_view_goal(id));
create policy goals_insert on public.goals for insert to authenticated
  with check (created_by = (select auth.uid()) and public.is_family_member(family_id));
create policy goals_update on public.goals for update to authenticated
  using (public.can_edit_goal(id)) with check (public.is_family_member(family_id));
create policy goals_delete on public.goals for delete to authenticated
  using (public.is_family_member(family_id)
         and (created_by = (select auth.uid()) or public.is_family_admin(family_id)));

create policy milestones_select on public.goal_milestones for select to authenticated
  using (public.can_view_goal(goal_id));
create policy milestones_write on public.goal_milestones for insert to authenticated
  with check (public.can_edit_goal(goal_id));
create policy milestones_update on public.goal_milestones for update to authenticated
  using (public.can_edit_goal(goal_id)) with check (public.can_edit_goal(goal_id));
create policy milestones_delete on public.goal_milestones for delete to authenticated
  using (public.can_edit_goal(goal_id));

create policy prayers_select on public.prayers for select to authenticated
  using (public.is_family_member(family_id)
         and (author_id = (select auth.uid())
              or visibility = 'family'
              or (visibility = 'shared' and (select auth.uid()) = any (shared_with))));
create policy prayers_insert on public.prayers for insert to authenticated
  with check (author_id = (select auth.uid()) and public.is_family_member(family_id));
create policy prayers_update on public.prayers for update to authenticated
  using (author_id = (select auth.uid()) and public.is_family_member(family_id))
  with check (author_id = (select auth.uid()));
create policy prayers_delete on public.prayers for delete to authenticated
  using (author_id = (select auth.uid()) and public.is_family_member(family_id));

create policy notifications_select on public.notifications for select to authenticated
  using (user_id = (select auth.uid()) and public.is_family_member(family_id));
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
revoke all on table public.conversations, public.conversation_members, public.messages,
  public.message_reactions, public.events, public.event_attendees, public.plan_ideas, public.plan_votes,
  public.tasks, public.goals, public.goal_milestones, public.prayers, public.notifications
from anon, authenticated;

grant select on public.conversations, public.conversation_members to authenticated;
grant update (muted, last_read_at) on public.conversation_members to authenticated;
grant select, insert on public.messages to authenticated;
grant update (body, deleted_at) on public.messages to authenticated;
grant select, insert, delete on public.message_reactions to authenticated;
grant select, insert, update, delete on public.events, public.plan_ideas, public.tasks, public.goals,
  public.goal_milestones, public.prayers to authenticated;
grant select, insert, delete on public.event_attendees to authenticated;
grant update (rsvp) on public.event_attendees to authenticated;
grant select, insert, update, delete on public.plan_votes to authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

revoke execute on function public.may_contact(uuid, uuid, uuid) from public, anon;
revoke execute on function public.get_or_create_direct_conversation(uuid, uuid) from public, anon;
revoke execute on function public.create_group_conversation(uuid, text, uuid[]) from public, anon;
revoke execute on function public.send_help_message(uuid, text, text, uuid) from public, anon;
revoke execute on function public.set_message_pinned(uuid, boolean) from public, anon;
revoke execute on function public.conversation_read_states(uuid) from public, anon;
grant execute on function
  public.may_contact(uuid, uuid, uuid),
  public.get_or_create_direct_conversation(uuid, uuid),
  public.create_group_conversation(uuid, text, uuid[]),
  public.send_help_message(uuid, text, text, uuid),
  public.set_message_pinned(uuid, boolean),
  public.conversation_read_states(uuid)
to authenticated;

-- Internal trigger functions are not callable by clients.
revoke execute on function public.messages_before_insert(), public.messages_after_insert(),
  public.reactions_before_insert(), public.attendees_before_insert(), public.votes_before_insert(),
  public.tasks_before_write(), public.tasks_after_assign(), public.milestones_before_insert(),
  public.prayers_before_write()
from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Realtime: chat and notifications stream through Supabase Realtime, which
-- applies the RLS policies above to every subscriber.
-- ---------------------------------------------------------------------------
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.messages, public.message_reactions, public.notifications;
  end if;
end $$;
