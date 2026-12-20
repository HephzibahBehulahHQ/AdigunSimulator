-- ROOT ONLY: optional rollback test on the operator-selected vnckoocsookbaqalybje project.
-- Initialise hb.acceptance.email_a and hb.acceptance.email_b privately in THIS SAME SQL session.
-- Use only the two owner-controlled addresses; never put passwords, OTPs, JWTs or cookies here.
-- Requires actual existing registered accounts + matching live verified/provider sessions.
-- Creates no Auth users/sessions, changes no memberships, writes no storage.objects metadata.
-- All temporary profile mutations are ROLLED BACK. On any failure explicitly ROLLBACK; never COMMIT.
begin;
set local lock_timeout='2s';
set local statement_timeout='5s';
set local row_security=on;
do $$ begin
  if nullif(current_setting('hb.acceptance.email_a',true),'') is null or nullif(current_setting('hb.acceptance.email_b',true),'') is null then
    raise exception 'Missing private owner-email settings; stop without inventing account/session fixtures';
  end if;
  if lower(current_setting('hb.acceptance.email_a'))=lower(current_setting('hb.acceptance.email_b')) then
    raise exception 'Two distinct owner-controlled accounts are required';
  end if;
  if to_regclass('public.adigun_simulator_profiles') is null then raise exception 'Reviewed profile migration is not installed; do not replay baseline account migrations';end if;
end $$;
create temporary table pg_temp.hb_simulator_profile_acceptance_actors on commit drop as
select distinct on(lower(u.email))
  case when lower(u.email)=lower(current_setting('hb.acceptance.email_a')) then 'A' else 'B' end as actor,
  u.id as user_id,verified.session_id
from auth.users u
join adigun_simulator_private.product_accounts membership on membership.user_id=u.id and lower(membership.login_email)=lower(u.email)
join adigun_simulator_private.verified_sessions verified on verified.user_id=u.id
join auth.sessions provider_session on provider_session.id=verified.session_id and provider_session.user_id=u.id
where lower(u.email) in(lower(current_setting('hb.acceptance.email_a')),lower(current_setting('hb.acceptance.email_b')))
  and membership.email_verified_at is not null
  and verified.expires_at>statement_timestamp()+interval '1 minute'
order by lower(u.email),verified.verified_at desc;
do $$ begin
  if (select count(*) from pg_temp.hb_simulator_profile_acceptance_actors)<>2 or (select count(distinct user_id) from pg_temp.hb_simulator_profile_acceptance_actors)<>2 then
    raise exception 'Missing two existing registered owner accounts with usable verified/provider sessions; sign in privately, do not insert fake sessions';
  end if;
end $$;
grant select on pg_temp.hb_simulator_profile_acceptance_actors to authenticated;
set local role authenticated;
do $$ declare who record;begin
  select * into strict who from pg_temp.hb_simulator_profile_acceptance_actors where actor='B';
  perform set_config('request.jwt.claim.sub',who.user_id::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',who.user_id,'session_id',who.session_id,'is_anonymous',false)::text,true);
  assert public.adigun_simulator_has_verified_product_session(),'Actual B verified session prerequisite failed';
  insert into public.adigun_simulator_profiles(user_id,display_name) values(who.user_id,'HB rollback acceptance B')
    on conflict(user_id) do update set display_name=excluded.display_name;
  assert (select count(*)=1 from public.adigun_simulator_profiles where user_id=who.user_id),'B own profile acknowledgement missing';
end $$;
reset role;
set local role authenticated;
do $$ declare who record;foreign_id uuid;affected integer;begin
  select * into strict who from pg_temp.hb_simulator_profile_acceptance_actors where actor='A';
  select user_id into strict foreign_id from pg_temp.hb_simulator_profile_acceptance_actors where actor='B';
  perform set_config('request.jwt.claim.sub',who.user_id::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',who.user_id,'session_id',who.session_id,'is_anonymous',false)::text,true);
  assert public.adigun_simulator_has_verified_product_session(),'Actual A verified session prerequisite failed';
  insert into public.adigun_simulator_profiles(user_id,display_name) values(who.user_id,'HB rollback acceptance A')
    on conflict(user_id) do update set display_name=excluded.display_name;
  assert (select count(*)=1 from public.adigun_simulator_profiles),'A list must include only its own profile';
  assert (select count(*)=0 from public.adigun_simulator_profiles where user_id=foreign_id),'A direct B read unexpectedly allowed';
  update public.adigun_simulator_profiles set display_name='Forbidden foreign overwrite' where user_id=foreign_id;
  get diagnostics affected=row_count;assert affected=0,'A overwrite of B unexpectedly allowed';
  delete from public.adigun_simulator_profiles where user_id=foreign_id;
  get diagnostics affected=row_count;assert affected=0,'A deletion of B unexpectedly allowed';
  begin
    insert into public.adigun_simulator_profiles(user_id,display_name) values(foreign_id,'Forbidden foreign insert');
    raise exception 'A spoofed owner insert unexpectedly allowed';
  exception when insufficient_privilege then null;end;
end $$;
reset role;
set local role authenticated;
do $$ declare who record;foreign_id uuid;affected integer;begin
  select * into strict who from pg_temp.hb_simulator_profile_acceptance_actors where actor='B';
  select user_id into strict foreign_id from pg_temp.hb_simulator_profile_acceptance_actors where actor='A';
  perform set_config('request.jwt.claim.sub',who.user_id::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',who.user_id,'session_id',who.session_id,'is_anonymous',false)::text,true);
  assert public.adigun_simulator_has_verified_product_session(),'Actual B session no longer usable';
  assert (select count(*)=0 from public.adigun_simulator_profiles where user_id=foreign_id),'B direct A read unexpectedly allowed';
  update public.adigun_simulator_profiles set display_name='Forbidden foreign overwrite' where user_id=foreign_id;
  get diagnostics affected=row_count;assert affected=0,'B overwrite of A unexpectedly allowed';
  delete from public.adigun_simulator_profiles where user_id=foreign_id;
  get diagnostics affected=row_count;assert affected=0,'B deletion of A unexpectedly allowed';
end $$;
reset role;
set local role anon;
do $$ begin
  begin perform 1 from public.adigun_simulator_profiles;raise exception 'Anonymous profile access unexpectedly granted';
  exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;
select 'PASS: existing-owner/session profile RLS exercise rolled back; no Auth or Storage writes' as result;
