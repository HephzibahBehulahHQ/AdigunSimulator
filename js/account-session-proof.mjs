import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './supabase-public-config.mjs';

// Read through the captured bearer, never through the shared SDK's mutable session.
// A provider response is authoritative; cached user fields only supply refusal checks.
export async function readAccountSessionInfo(session, {fetchImpl=globalThis.fetch,url=SUPABASE_URL,key=SUPABASE_PUBLISHABLE_KEY}={}) {
  if(typeof session?.access_token!=='string'||!session.access_token||!session.user?.id)return null;
  const started=performance.now();
  const response=await fetchImpl(url+'/rest/v1/rpc/adigun_simulator_session_info',{
    method:'POST',headers:{apikey:key,Authorization:'Bearer '+session.access_token,'Content-Type':'application/json'},body:'{}',cache:'no-store'
  });
  if(!response.ok)throw new Error('account-unavailable');
  const info=await response.json();
  if(!info||info.userId!==session.user.id||typeof info.sessionEpoch!=='string'||!info.sessionEpoch||!Number.isFinite(info.serverNow)||!Number.isFinite(info.expiresAt)||info.expiresAt<=info.serverNow)return null;
  const remaining=info.expiresAt-info.serverNow-(performance.now()-started);
  if(remaining<=0)return null;
  return {userId:info.userId,sessionEpoch:info.sessionEpoch,serverNow:info.serverNow,expiresAt:info.expiresAt,deadline:performance.now()+remaining};
}
