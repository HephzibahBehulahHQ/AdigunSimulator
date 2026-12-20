import test from 'node:test';
import assert from 'node:assert/strict';
import {readAccountSessionInfo} from '../js/account-session-proof.mjs';
import {createAccountSession} from '../js/account-auth.mjs';
import {createAccountProjectScope} from '../js/account-project-scope.mjs';
const session=(id,epoch=id+'-1')=>({access_token:'opaque-'+epoch,user:{id,email:id+'@example.test'}});
const info=s=>({userId:s.user.id,sessionEpoch:s.access_token.slice(7),serverNow:1,expiresAt:1001});
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
function fixture(opening){let current=opening,notify;const client={auth:{onAuthStateChange:fn=>(notify=fn,{data:{subscription:{unsubscribe(){}}}}),getSession:async()=>({data:{session:current},error:null}),signOut:async()=>{current=null;return {data:{},error:null}}}};return {client,switch(s){current=s},event(name,s){current=s;notify(name,s)}};}
test('captured bearer metadata refuses a different actual provider UID and never uses mutable SDK RPC',async()=>{
 const s=session('A');let authorization;
 const result=await readAccountSessionInfo(s,{url:'https://provider.example.test',key:'public',fetchImpl:async(_url,options)=>{authorization=options.headers.Authorization;return Response.json(info(session('B')))}});
 assert.equal(authorization,'Bearer '+s.access_token);assert.equal(result,null);
});
test('SDK actor B before event delivery cannot open A device namespace from a delayed A proof',async()=>{
 const f=fixture(session('A'));let release;const scope=createAccountProjectScope({storage:storage(),sessionStorage:null});
 const account=createAccountSession(f.client,{events:null,storage:storage(),sessionInfo:async s=>{await new Promise(r=>release=r);return info(s)},onState:s=>scope.transition(s)});
 const pending=account.initialize();await new Promise(r=>setTimeout(r,0));f.switch(session('B'));release();await pending;
 assert.equal(account.state.user,null);assert.equal(scope.owner,'guest');account.dispose();
});
test('same UID fresh login invalidates old captured workspace callbacks',()=>{
 const scope=createAccountProjectScope({storage:storage(),sessionStorage:null});
 scope.transition({status:'signed-in',user:{id:'A'},sessionEpoch:'first'});const old=scope.capture();
 scope.transition({status:'signed-in',user:{id:'A'},sessionEpoch:'second'});assert.equal(old(),false);assert.equal(scope.owner,'A');
});
test('same-browser logout blanks owner before cleanup and refuses late authoritative answer',async()=>{
 const f=fixture(session('A'));let release,delay=false;const scope=createAccountProjectScope({storage:storage(),sessionStorage:null});
 const account=createAccountSession(f.client,{events:null,storage:storage(),sessionInfo:async s=>{if(delay)await new Promise(r=>release=r);return info(s)},onState:s=>scope.transition(s)});
 await account.initialize();assert.equal(scope.owner,'A');delay=true;const pending=account.revalidate();await new Promise(r=>setTimeout(r,0));await account.signOut();assert.equal(scope.owner,'guest');release();await pending;assert.equal(account.state.user,null);account.dispose();
});

test('device callbacks refuse an elapsed authoritative deadline even before timer delivery',()=>{
 const scope=createAccountProjectScope({storage:storage(),sessionStorage:null});
 scope.transition({status:'signed-in',user:{id:'A'},sessionEpoch:'first',deadline:performance.now()-1});
 assert.equal(scope.capture()(),false);
});
