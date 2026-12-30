-- READ-ONLY. Intended runtime project: vnckoocsookbaqalybje (verify operator-selected project).
-- Returns no proof/key, user email, token, profile or object payload.
begin transaction read only;
do $$ begin
  if to_regclass('auth.users') is null or to_regclass('auth.sessions') is null then raise exception 'Missing provider auth prerequisites';end if;
  if to_regclass('storage.buckets') is null or to_regclass('storage.objects') is null or to_regprocedure('storage.foldername(text)') is null then raise exception 'Missing provider Storage prerequisites';end if;
  if to_regprocedure('adigun_simulator_private.has_verified_session()') is null or to_regprocedure('public.adigun_simulator_has_verified_product_session()') is null then raise exception 'Missing existing Simulator verified-session functions; do not replay baseline';end if;
  if not exists(select 1 from pg_roles where rolname='authenticated') or not exists(select 1 from pg_roles where rolname='anon') then raise exception 'Missing provider roles';end if;
  if exists(select 1 from pg_roles where rolname in('anon','authenticated') and rolbypassrls) then raise exception 'Unexpected provider role bypasses RLS';end if;
  if not has_function_privilege('authenticated','adigun_simulator_private.has_verified_session()','EXECUTE') then raise exception 'Verified-session function is not executable by authenticated role';end if;
  if not (select relrowsecurity from pg_class where oid='storage.objects'::regclass) then raise exception 'Storage object RLS is not enabled; stop rather than alter shared storage';end if;
  if to_regclass('public.adigun_simulator_profiles') is not null or exists(select 1 from storage.buckets where id='adigun-simulator-avatars') then raise exception 'Simulator profile/bucket collision; stop without overwriting';end if;
  if to_regprocedure('adigun_simulator_private.profile_timestamp()') is not null or exists(select 1 from pg_policies where schemaname='storage' and tablename='objects' and policyname in('adigun_simulator_avatar_owner','adigun_simulator_avatar_member_boundary','adigun_simulator_avatar_anon_boundary')) then raise exception 'Simulator function/policy collision; stop';end if;
end $$;
select 'PASS: existing Simulator account/Storage prerequisites present, RLS enforced, new profile names absent' as preflight;
rollback;
