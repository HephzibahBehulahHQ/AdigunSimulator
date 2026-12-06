-- Admin-only adapter for Simulator membership; NEVER deletes or bans shared Auth users/sessions.
-- Deploy with a reviewed service-role-only hb-admin-accounts Edge Function.
begin;
create table if not exists public.hb_admin_operations (
 id uuid primary key default gen_random_uuid(), created_at timestamptz not null default now(),
 actor_email text not null, target_user_id uuid not null,
 action text not null check (action in ('pause_login_24h','allow_login')),
 reason text not null check (length(reason) between 10 and 500),
 status text not null check (status in ('requested','succeeded','failed'))
);
alter table public.hb_admin_operations add column if not exists product_id text not null default 'shared-auth';
alter table public.hb_admin_operations add column if not exists target_session_id uuid;
alter table public.hb_admin_operations add column if not exists affected_sessions integer;
alter table public.hb_admin_operations drop constraint if exists hb_admin_operations_action_check;
alter table public.hb_admin_operations add constraint hb_admin_operations_action_check check (action in ('pause_login_24h','allow_login','sign_out_session','sign_out_all_sessions'));
alter table public.hb_admin_operations enable row level security;
revoke all on public.hb_admin_operations from public, anon, authenticated;
grant select,insert,update on public.hb_admin_operations to service_role;

create function public.hb_admin_simulator_account(p_user_id uuid)
returns table(id uuid,email text,product text,"verifiedMembership" boolean,owner boolean,created_at timestamptz,last_sign_in_at timestamptz)
language sql stable security definer set search_path=''
as $$
 select member.user_id,member.login_email,'adigun-simulator'::text,true,
   lower(member.login_email) in ('isaacadigunoluwole@gmail.com','adminhephzibahbehulah@gmail.com')
   or lower(provider.email) in ('isaacadigunoluwole@gmail.com','adminhephzibahbehulah@gmail.com'),
   provider.created_at,provider.last_sign_in_at
 from adigun_simulator_private.product_accounts member join auth.users provider on provider.id=member.user_id
 where member.user_id=p_user_id;
$$;
create function public.hb_admin_simulator_accounts(p_limit integer default 50,p_offset integer default 0,p_test_user uuid default null)
returns table(id uuid,email text,product text,"verifiedMembership" boolean,owner boolean,created_at timestamptz,last_sign_in_at timestamptz)
language sql stable security definer set search_path=''
as $$
 select member.user_id,member.login_email,'adigun-simulator'::text,true,
   lower(member.login_email) in ('isaacadigunoluwole@gmail.com','adminhephzibahbehulah@gmail.com')
   or lower(provider.email) in ('isaacadigunoluwole@gmail.com','adminhephzibahbehulah@gmail.com'),
   provider.created_at,provider.last_sign_in_at
 from adigun_simulator_private.product_accounts member join auth.users provider on provider.id=member.user_id
 where p_limit between 1 and 50 and p_offset between 0 and 499950 and (p_test_user is null or member.user_id=p_test_user)
 order by member.user_id limit least(greatest(p_limit,1),50) offset greatest(p_offset,0);
$$;
create function public.hb_admin_simulator_sessions(p_user_id uuid)
returns table(id uuid,user_id uuid,product text,created_at timestamptz,refreshed_at timestamptz,expires_at timestamptz)
language plpgsql stable security definer set search_path=''
as $$
begin
 if not exists(select 1 from adigun_simulator_private.product_accounts where product_accounts.user_id=p_user_id) then
  raise exception 'Product membership unconfirmed' using errcode='42501';
 end if;
 return query select verified.session_id,verified.user_id,'adigun-simulator'::text,provider.created_at,provider.refreshed_at,verified.expires_at
 from adigun_simulator_private.verified_sessions verified
 join adigun_simulator_private.product_accounts member on member.user_id=verified.user_id
 join auth.sessions provider on provider.id=verified.session_id and provider.user_id=verified.user_id
 where verified.user_id=p_user_id order by verified.verified_at desc limit 100;
end;
$$;
create function public.hb_admin_simulator_revoke(p_user_id uuid,p_session_id uuid,p_action text,p_request_id uuid,p_actor_email text,p_reason text,p_confirmation text)
returns jsonb language plpgsql volatile security definer set search_path=''
as $$
declare
 target record; previous record; inserted uuid;
 removed integer; expected text;
begin
 if p_user_id is null or p_request_id is null or p_action is null or p_action not in ('sign_out_session','sign_out_all_sessions')
  or p_actor_email is null or length(trim(p_actor_email))<3 or length(p_actor_email)>254
  or p_reason is null or length(trim(p_reason)) not between 10 and 500
  or (p_action='sign_out_session' and p_session_id is null)
  or (p_action='sign_out_all_sessions' and p_session_id is not null) then
  raise exception 'Invalid product session action' using errcode='22023';
 end if;
 select member.login_email,provider.email as provider_email into target
 from adigun_simulator_private.product_accounts member join auth.users provider on provider.id=member.user_id
 where member.user_id=p_user_id for update of member;
 if not found then raise exception 'Product membership unconfirmed' using errcode='42501'; end if;
 if lower(target.login_email) in ('isaacadigunoluwole@gmail.com','adminhephzibahbehulah@gmail.com')
 or lower(target.provider_email) in ('isaacadigunoluwole@gmail.com','adminhephzibahbehulah@gmail.com') then
  raise exception 'Owner account protected' using errcode='42501';
 end if;
 expected=(case when p_action='sign_out_session' then 'SIGN OUT SESSION ' else 'SIGN OUT ALL SESSIONS ' end)||target.login_email||' ON adigun-simulator'||(case when p_action='sign_out_session' then ' SESSION '||p_session_id::text else '' end);
 if p_confirmation is distinct from expected then raise exception 'Exact product confirmation required' using errcode='22023'; end if;
 insert into public.hb_admin_operations(id,actor_email,target_user_id,target_session_id,product_id,action,reason,status)
 values(p_request_id,lower(trim(p_actor_email)),p_user_id,p_session_id,'adigun-simulator',p_action,trim(p_reason),'requested')
 on conflict(id) do nothing returning id into inserted;
 if inserted is null then
  select actor_email,target_user_id,target_session_id,product_id,action,reason,status,affected_sessions into previous from public.hb_admin_operations where hb_admin_operations.id=p_request_id for update;
  if previous.product_id is distinct from 'adigun-simulator' or previous.actor_email is distinct from lower(trim(p_actor_email))
   or previous.target_user_id is distinct from p_user_id or previous.target_session_id is distinct from p_session_id
   or previous.action is distinct from p_action or previous.reason is distinct from trim(p_reason) or previous.status is distinct from 'succeeded' then
   raise exception 'Operation identifier conflict or unconfirmed outcome' using errcode='23505';
  end if;
  return jsonb_build_object('product','adigun-simulator','request_id',p_request_id,'status','succeeded','revoked_sessions',previous.affected_sessions);
 end if;
 if p_action='sign_out_session' and not exists(
  select 1 from adigun_simulator_private.verified_sessions verified join auth.sessions provider
   on provider.id=verified.session_id and provider.user_id=verified.user_id
  where verified.session_id=p_session_id and verified.user_id=p_user_id
 ) then raise exception 'Product session membership unconfirmed' using errcode='42501'; end if;
 -- This is the ONLY session deletion: product-specific membership rows, not auth.sessions.
 delete from adigun_simulator_private.verified_sessions
 where user_id=p_user_id and (p_action='sign_out_all_sessions' or session_id=p_session_id);
 get diagnostics removed=row_count;
 update public.hb_admin_operations set status='succeeded',affected_sessions=removed where hb_admin_operations.id=p_request_id;
 return jsonb_build_object('product','adigun-simulator','request_id',p_request_id,'status','succeeded','revoked_sessions',removed);
end;
$$;
create function public.hb_admin_simulator_capabilities()
returns table(version integer,product text,scope text,list_accounts boolean,list_sessions boolean,sign_out_session boolean,sign_out_all_sessions boolean)
language sql stable security definer set search_path=''
as $$select 1,'adigun-simulator'::text,'product-membership'::text,true,true,true,true;$$;

revoke all on function public.hb_admin_simulator_account(uuid),public.hb_admin_simulator_accounts(integer,integer,uuid),public.hb_admin_simulator_sessions(uuid),public.hb_admin_simulator_revoke(uuid,uuid,text,uuid,text,text,text),public.hb_admin_simulator_capabilities() from public,anon,authenticated;
grant execute on function public.hb_admin_simulator_account(uuid),public.hb_admin_simulator_accounts(integer,integer,uuid),public.hb_admin_simulator_sessions(uuid),public.hb_admin_simulator_revoke(uuid,uuid,text,uuid,text,text,text),public.hb_admin_simulator_capabilities() to service_role;
commit;
