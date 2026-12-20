-- Disposable PostgreSQL fixture only; no connection to the shared provider.
create role anon;
create role authenticated;
create schema auth;
create schema extensions;
create extension pgcrypto schema extensions;
create table auth.users(id uuid primary key,email text);
create table auth.sessions(id uuid primary key,user_id uuid references auth.users(id));
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
grant usage on schema auth to anon,authenticated;
create schema storage;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text references storage.buckets(id),name text,metadata jsonb default '{}');
create function storage.foldername(text) returns text[] language sql immutable as $$ select (string_to_array($1,'/'))[1:array_length(string_to_array($1,'/'),1)-1] $$;
alter table storage.objects enable row level security;
grant usage on schema storage to anon,authenticated;
grant select,insert,update,delete on storage.objects to anon,authenticated;
-- Simulate an existing other-product broad policy: new restrictive guards must protect only our bucket.
create policy existing_shared_storage_access on storage.objects for all to anon,authenticated using(true) with check(true);
insert into storage.buckets values('other-product','other-product',false,1024,array['text/plain']);
insert into storage.objects(bucket_id,name) values('other-product','unchanged.txt');
\i /work/supabase/migrations/20261122165339_adigun_simulator_product_accounts.sql
\i /work/supabase/profile-preflight.sql
\i /work/supabase/migrations/20261220000100_adigun_simulator_private_profiles.sql
insert into auth.users values ('11111111-1111-4111-a111-111111111111','a@example.test'),('22222222-2222-4222-a222-222222222222','b@example.test'),('55555555-5555-4555-a555-555555555555','unverified@example.test');
insert into auth.sessions values ('33333333-3333-4333-a333-333333333333','11111111-1111-4111-a111-111111111111'),('44444444-4444-4444-a444-444444444444','22222222-2222-4222-a222-222222222222');
insert into adigun_simulator_private.product_accounts(user_id,login_email,password_hash) select id,email,'test-only-no-real-password' from auth.users where email<>'unverified@example.test';
insert into adigun_simulator_private.verified_sessions(session_id,user_id,expires_at) select id,user_id,statement_timestamp()+interval '1 hour' from auth.sessions;
set role authenticated;
set request.jwt.claim.sub='11111111-1111-4111-a111-111111111111';
set request.jwt.claims='{"sub":"11111111-1111-4111-a111-111111111111","session_id":"33333333-3333-4333-a333-333333333333","is_anonymous":false}';
insert into public.adigun_simulator_profiles(user_id,display_name,avatar_path,updated_at) values(auth.uid(),'A profile','11111111-1111-4111-a111-111111111111/a.png','2000-01-01');
insert into storage.objects(bucket_id,name) values('adigun-simulator-avatars','11111111-1111-4111-a111-111111111111/a.png');
do $$ begin
 assert (select count(*)=1 from public.adigun_simulator_profiles),'A sees own profile';
 assert (select updated_at>now()-interval '1 minute' from public.adigun_simulator_profiles),'server timestamp overrides client';
 assert (select count(*)=1 from storage.objects where bucket_id='adigun-simulator-avatars'),'A sees own avatar';
 begin update public.adigun_simulator_profiles set avatar_path='11111111-1111-4111-a111-111111111111/../B.png';raise exception 'invalid path accepted';exception when check_violation then null;end;
end $$;
set request.jwt.claim.sub='22222222-2222-4222-a222-222222222222';
set request.jwt.claims='{"sub":"22222222-2222-4222-a222-222222222222","session_id":"44444444-4444-4444-a444-444444444444","is_anonymous":false}';
do $$ declare affected integer; begin
 assert (select count(*)=0 from public.adigun_simulator_profiles),'B list/read cannot see A';
 assert (select count(*)=0 from storage.objects where bucket_id='adigun-simulator-avatars'),'broad preexisting policy cannot expose A avatar';
 update public.adigun_simulator_profiles set display_name='B overwrite' where user_id='11111111-1111-4111-a111-111111111111';get diagnostics affected=row_count;assert affected=0,'B cannot overwrite A';
 delete from public.adigun_simulator_profiles where user_id='11111111-1111-4111-a111-111111111111';get diagnostics affected=row_count;assert affected=0,'B cannot delete A';
 begin insert into public.adigun_simulator_profiles(user_id,display_name) values('11111111-1111-4111-a111-111111111111','B spoof');raise exception 'B spoof accepted';exception when insufficient_privilege then null;end;
 begin insert into storage.objects(bucket_id,name) values('adigun-simulator-avatars','11111111-1111-4111-a111-111111111111/spoof.png');raise exception 'B avatar spoof accepted';exception when insufficient_privilege then null;end;
 delete from storage.objects where bucket_id='adigun-simulator-avatars';get diagnostics affected=row_count;assert affected=0,'B cannot delete A avatar';
 assert (select count(*)=1 from storage.objects where bucket_id='other-product'),'other-product access unchanged';
end $$;
set request.jwt.claim.sub='55555555-5555-4555-a555-555555555555';
set request.jwt.claims='{"sub":"55555555-5555-4555-a555-555555555555","session_id":"66666666-6666-4666-a666-666666666666","is_anonymous":false}';
do $$ begin
 assert (select count(*)=0 from public.adigun_simulator_profiles),'unverified provider member sees no profile';
 begin insert into public.adigun_simulator_profiles(user_id,display_name) values(auth.uid(),'Unverified');raise exception 'unverified insert accepted';exception when insufficient_privilege then null;end;
end $$;
reset role;
-- Exercise the optional root-only rollback script with the already-existing disposable actors.
do $$ begin perform set_config('hb.acceptance.email_a','a@example.test',false);perform set_config('hb.acceptance.email_b','b@example.test',false);end $$;
\i /work/tests/account-profile-existing-session-rollback.sql
do $$ begin assert (select count(*)=1 from public.adigun_simulator_profiles),'Optional rollback must not retain B test profile';assert (select display_name='A profile' from public.adigun_simulator_profiles),'Optional rollback must preserve original A profile';end $$;
delete from adigun_simulator_private.verified_sessions where user_id='11111111-1111-4111-a111-111111111111';
set role authenticated;
set request.jwt.claim.sub='11111111-1111-4111-a111-111111111111';
set request.jwt.claims='{"sub":"11111111-1111-4111-a111-111111111111","session_id":"33333333-3333-4333-a333-333333333333","is_anonymous":false}';
do $$ begin assert (select count(*)=0 from public.adigun_simulator_profiles),'revoked session denied';assert (select count(*)=0 from storage.objects where bucket_id='adigun-simulator-avatars'),'revoked avatar access denied';end $$;
reset role;
set role anon;
set request.jwt.claim.sub='';
set request.jwt.claims='{}';
do $$ begin
 begin perform 1 from public.adigun_simulator_profiles;raise exception 'anonymous profile access granted';exception when insufficient_privilege then null;end;
 assert (select count(*)=0 from storage.objects where bucket_id='adigun-simulator-avatars'),'anonymous avatar access denied despite broad policy';
 assert (select count(*)=1 from storage.objects where bucket_id='other-product'),'other-product anonymous policy unchanged';
end $$;
reset role;
select 'PASS: actual PostgreSQL owner/session RLS, A/B direct IDs, avatar constraints, broad-policy defence and other-bucket preservation' as result;
