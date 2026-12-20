import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {createAccountSession} from '../js/account-auth.mjs';
import {createCloudProjectStore} from '../js/cloud-projects.mjs';
const sql=await readFile(new URL('../supabase/migrations/20261206180000_simulator_admin_session_adapter.sql',import.meta.url),'utf8');
test('Admin adapter migration restricts every RPC to service role and never deletes shared Auth identity/session',()=>{
 assert.doesNotMatch(sql,/select\s+\*/i);
 assert.doesNotMatch(sql,/(?:delete\s+from|update|truncate\s+(?:table\s+)?)\s+auth\.(?:users|sessions|refresh_tokens)/i);
 assert.match(sql,/delete from adigun_simulator_private\.verified_sessions\s+where user_id=p_user_id and \(p_action='sign_out_all_sessions' or session_id=p_session_id\)/);
 for(const functionName of ['account','accounts','sessions','revoke','capabilities']){
  assert.match(sql,new RegExp('create function public\\.hb_admin_simulator_'+functionName+'\\('));
 }
 assert.match(sql,/revoke all on function[\s\S]+from public,anon,authenticated/);
 assert.match(sql,/grant execute on function[\s\S]+to service_role/);
 assert.match(sql,/security definer set search_path=''/);
 assert.doesNotMatch(sql,/grant\s+(?:all|execute)[\s\S]*?to\s+(?:public|anon|authenticated)/i);
});
test('transactional product audit includes session, confirmation, owner guard and idempotency before deletion',()=>{
 assert.match(sql,/target_session_id uuid/);assert.match(sql,/product_id text not null default 'shared-auth'/);
 assert.match(sql,/p_session_id::text/);assert.match(sql,/SESSION '/);
 assert.match(sql,/Owner account protected/);
 assert.match(sql,/previous\.product_id is distinct from 'adigun-simulator'/);
 assert.match(sql,/previous\.target_session_id is distinct from p_session_id/);
 assert.match(sql,/on conflict\(id\) do nothing/);
 assert.ok(sql.indexOf('insert into public.hb_admin_operations')<sql.indexOf('delete from adigun_simulator_private.verified_sessions'));
 assert.match(sql,/begin;[\s\S]+commit;/);
});
test('native account gate rechecks revoked synthetic membership on next auth event',async()=>{
 let membership=true,listener;
 const user={id:'synthetic-test-user',email:'synthetic@example.test',is_anonymous:false};
 const native=createAccountSession({auth:{getSession:async()=>({data:{session:{user,access_token:'fixture-token'}}}),onAuthStateChange:fn=>{listener=fn;return {data:{subscription:{unsubscribe(){}}}};}},rpc:async name=>{
  assert.equal(name,'adigun_simulator_has_verified_product_session');return {data:membership,error:null};
 }},{sessionInfo:async()=>membership?{userId:user.id,sessionEpoch:'fixture-session',serverNow:1,expiresAt:1001}:null,storage:{getItem(){return '1';},setItem(){}}});
 assert.equal((await native.initialize()).status,'signed-in');
 membership=false;listener('TOKEN_REFRESHED',{user});
 await new Promise(resolve=>setTimeout(resolve,10));
 assert.equal(native.state.status,'account-required');native.dispose();
});
test('next protected cloud mutation maps native provider membership denial without discarding local work',async()=>{
 let membership=true;
 const client={from:()=>({delete:()=>{
   const filters={};
   return {
     eq(key,value){filters[key]=value;return this;},
     select(){
       assert.deepEqual(filters,{user_id:'synthetic-test-user',id:'synthetic-cloud-project'});
       return {maybeSingle:async()=>membership?{data:{id:'synthetic-cloud-project'},error:null}:{data:null,error:{code:'42501'}}};
     }
   };
 }})};
 const store=createCloudProjectStore(client,{getUserId:()=> 'synthetic-test-user'});
 assert.deepEqual(await store.remove('synthetic-cloud-project'),{id:'synthetic-cloud-project'});
 membership=false;
 await assert.rejects(store.remove('synthetic-cloud-project'),/access was denied/);
 const policy=await readFile(new URL('../supabase/migrations/20261122165900_adigun_simulator_require_verified_cloud_session.sql',import.meta.url),'utf8');
 assert.match(policy,/as restrictive/);assert.match(policy,/has_verified_session\(\)/);
});
