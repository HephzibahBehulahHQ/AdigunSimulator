-- CANDIDATE ONLY. No blanket db push. Root must review and verify namespace absence before applying.
begin;
do $$ begin
  if to_regclass('public.adigun_simulator_profiles') is not null then
    raise exception 'Simulator profile namespace already exists; abort rather than overwrite';
  end if;
  if exists(select 1 from storage.buckets where id='adigun-simulator-avatars') then
    raise exception 'Simulator avatar bucket already exists; abort rather than adopt';
  end if;
  if to_regprocedure('adigun_simulator_private.has_verified_session()') is null then
    raise exception 'Simulator verified-session prerequisite is absent';
  end if;
end $$;
create table public.adigun_simulator_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check(length(btrim(display_name)) between 1 and 80),
  avatar_path text check(avatar_path is null or (left(avatar_path,length(user_id::text)+1)=user_id::text||'/' and position('..' in avatar_path)=0)),
  updated_at timestamptz not null default now()
);
alter table public.adigun_simulator_profiles enable row level security;
alter table public.adigun_simulator_profiles force row level security;
revoke all on public.adigun_simulator_profiles from public, anon, authenticated;
grant select,insert,update,delete on public.adigun_simulator_profiles to authenticated;
create policy adigun_simulator_profile_owner on public.adigun_simulator_profiles
for all to authenticated
using (user_id=(select auth.uid()) and (select adigun_simulator_private.has_verified_session()))
with check (user_id=(select auth.uid()) and (select adigun_simulator_private.has_verified_session()));
create function adigun_simulator_private.profile_timestamp() returns trigger
language plpgsql set search_path='' as $$ begin new.updated_at=now(); return new; end $$;
revoke all on function adigun_simulator_private.profile_timestamp() from public, anon, authenticated;
create trigger adigun_simulator_profile_updated before insert or update on public.adigun_simulator_profiles
for each row execute function adigun_simulator_private.profile_timestamp();
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('adigun-simulator-avatars','adigun-simulator-avatars',false,2097152,array['image/png','image/jpeg','image/webp']);
create policy adigun_simulator_avatar_owner on storage.objects
for all to authenticated
using (bucket_id='adigun-simulator-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text and (select adigun_simulator_private.has_verified_session()))
with check (bucket_id='adigun-simulator-avatars' and (storage.foldername(name))[1]=(select auth.uid())::text and (select adigun_simulator_private.has_verified_session()));
-- Restrictive policies protect this bucket even if another application's existing permissive policy is broad.
-- These predicates do not grant any access to other buckets.
create policy adigun_simulator_avatar_member_boundary on storage.objects as restrictive
for all to authenticated
using (bucket_id<>'adigun-simulator-avatars' or ((storage.foldername(name))[1]=(select auth.uid())::text and (select adigun_simulator_private.has_verified_session())))
with check (bucket_id<>'adigun-simulator-avatars' or ((storage.foldername(name))[1]=(select auth.uid())::text and (select adigun_simulator_private.has_verified_session())));
create policy adigun_simulator_avatar_anon_boundary on storage.objects as restrictive
for all to anon
using (bucket_id<>'adigun-simulator-avatars')
with check (bucket_id<>'adigun-simulator-avatars');
commit;
