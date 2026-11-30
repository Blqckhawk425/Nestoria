-- ============================================================================
-- Our Eden — Private family storage
-- Object path convention:  {family_id}/{area}/...
--   {family_id}/chat/{conversation_id}/{uuid}-{name}   chat attachments
--   {family_id}/memories/{uuid}-{name}                  (Phase 4)
--   {family_id}/avatars/{user_id}-{uuid}                profile images
-- The bucket is private: files are served only through short-lived signed URLs
-- created for callers who pass these policies.
-- ============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('family-media', 'family-media', false, 209715200,
        array['image/jpeg','image/png','image/webp','image/heic','image/gif',
              'video/mp4','video/quicktime','video/webm',
              'audio/mpeg','audio/mp4','audio/webm','audio/ogg',
              'application/pdf','text/plain'])
on conflict (id) do update set public = false;

create or replace function public.try_uuid(t text)
returns uuid language plpgsql immutable set search_path = '' as $$
begin
  return t::uuid;
exception when others then
  return null;
end $$;

create or replace function public.can_read_family_object(object_name text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare
  fid uuid := public.try_uuid(split_part(object_name, '/', 1));
  area text := split_part(object_name, '/', 2);
begin
  if fid is null or not public.is_family_member(fid) then
    return false;
  end if;
  if area = 'chat' then
    -- chat attachments are limited to the members of that conversation
    return public.is_conversation_member(public.try_uuid(split_part(object_name, '/', 3)));
  end if;
  return area in ('memories', 'avatars', 'documents');
end $$;

create or replace function public.can_write_family_object(object_name text)
returns boolean language plpgsql stable security definer set search_path = '' as $$
declare area text := split_part(object_name, '/', 2);
begin
  if not public.can_read_family_object(object_name) then
    return false;
  end if;
  if area = 'avatars' then
    -- users may only write their own avatar: avatars/{user_id}-{random}
    return starts_with(split_part(object_name, '/', 3), (select auth.uid())::text || '-');
  end if;
  return true;
end $$;

create policy family_media_select on storage.objects for select to authenticated
  using (bucket_id = 'family-media' and public.can_read_family_object(name));

create policy family_media_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'family-media' and owner = (select auth.uid())
              and public.can_write_family_object(name));

create policy family_media_delete on storage.objects for delete to authenticated
  using (bucket_id = 'family-media'
         and public.can_read_family_object(name)
         and (owner = (select auth.uid())
              or public.is_family_admin(public.try_uuid(split_part(name, '/', 1)))));
-- No UPDATE policy: objects are immutable; replace by delete + upload.

revoke execute on function public.can_read_family_object(text), public.can_write_family_object(text)
  from public, anon;
grant execute on function public.can_read_family_object(text), public.can_write_family_object(text)
  to authenticated;
