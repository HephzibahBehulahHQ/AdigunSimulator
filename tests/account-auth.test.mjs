import test from "node:test";
import assert from "node:assert/strict";
import { createAccountClient, createAccountSession as realAccountSession } from "../js/account-auth.mjs";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "../js/supabase-public-config.mjs";

// Legacy lifecycle cases use an injected authoritative proof fixture. Captured HTTP
// proof validation and principal/epoch races are covered in account-owner-proof.test.
function createAccountSession(client, options={}) {
  return realAccountSession(client,{sessionInfo:async session=>{
    const result=await client.rpc("adigun_simulator_session_info");
    if(result.error)throw result.error;
    return result.data===true?{userId:session.user.id,sessionEpoch:"fixture-"+session.user.id,serverNow:1,expiresAt:1001}:null;
  },...options});
}
function fixtureSession(session) {
  if(!session)return null;
  const user={id:"fixture-owner",...session.user};
  return {...session,user,access_token:session.access_token??"fixture-token-"+user.id};
}
function mockClient({ session = null, getSessionError = null } = {}) {
  session=fixtureSession(session);
  const calls = [];
  const auth = {
    onAuthStateChange() {
      return { data: { subscription: { unsubscribe: () => calls.push(["unsubscribe"]) } } };
    },
    async getSession() {
      return { data: { session }, error: getSessionError };
    },
    async setSession(tokens) { calls.push(["setSession", tokens]); session=fixtureSession({...tokens,user:{id:"fixture-owner",email:"owner@example.test"}});return {data:{session},error:null}; },
    async signOut() { calls.push(["signOut"]); return { data: {}, error: null }; }
  };
  return { client: { auth, rpc: async () => ({ data: false, error: null }) }, calls };
}

test("account client uses PKCE, persisted sessions, and only the configured publishable key", () => {
  assert.match(SUPABASE_URL, /^https:\/\/[a-z0-9]+\.supabase\.co$/);
  assert.match(SUPABASE_PUBLISHABLE_KEY, /^sb_publishable_/);
  let arguments_;
  const client = createAccountClient({
    url: "https://project.example.test",
    publishableKey: "sb_publishable_test",
    create: (...args) => { arguments_ = args; return { configured: true }; }
  });
  assert.deepEqual(client, { configured: true });
  assert.equal(arguments_[0], "https://project.example.test");
  assert.equal(arguments_[1], "sb_publishable_test");
  assert.deepEqual(arguments_[2].auth, {
    autoRefreshToken: true,
    detectSessionInUrl: false,
    flowType: "pkce",
    persistSession: true,
    storageKey: "adigun-simulator.auth.v1"
  });
  assert.throws(() => createAccountClient({ url: "", publishableKey: "" }), /not configured/);
});

test("the committed browser SDK bundle exposes Supabase Auth without runtime package resolution", () => {
  const client = createAccountClient();
  assert.equal(typeof client.auth.signUp, "function");
  assert.equal(typeof client.auth.signInWithPassword, "function");
  assert.equal(typeof client.auth.resetPasswordForEmail, "function");
  client.auth.stopAutoRefresh();
});

test("a provider session alone cannot open Simulator cloud access", async () => {
  const mock = mockClient({ session: { user: { email: "owner@example.test" } } });
  const account = createAccountSession(mock.client);
  assert.equal((await account.initialize()).status, "account-required");
  account.dispose();
  assert.deepEqual(mock.calls.at(-1), ["unsubscribe"]);
});

test("Simulator only exposes account state after the Worker completes a fresh OTP challenge", async () => {
  const mock = mockClient();
  const requests = [];
  mock.client.rpc = async name => ({ data: name === "adigun_simulator_session_info", error: null });
  const account = createAccountSession(mock.client, { storage: { getItem: () => "1", setItem() {} }, fetchImpl: async (url, options) => {
    assert.equal(url, "/api/account");
    assert.equal(options.credentials, "same-origin");
    const body = JSON.parse(options.body);
    if (body.step === "guest") return Response.json({ step:"guest", remainingMs:0 });
    requests.push(body);
    return Response.json(body.step === "begin" ? { step: "verify" } : { step: "signed-in", session: { access_token: "test", refresh_token: "test" } });
  } });
  await account.initialize();
  await account.begin("sign-in", " owner@example.test ", "correct horse battery staple");
  assert.equal(account.state.status, "guest-expired");
  assert.equal(await account.verify("12345678"), "signed-in");
  assert.equal(account.state.user.email, "owner@example.test");
  assert.equal("access_token" in account.state, false);
  assert.deepEqual(requests.map(request => request.step), ["begin", "verify"]);
  await account.signOut();
  assert.equal(account.state.status, "account-required");
});

test("a local session read failure leaves account auth unavailable without blocking guest projects", async () => {
  const mock = mockClient({ getSessionError: new Error("storage blocked") });
  const account = createAccountSession(mock.client);
  assert.equal((await account.initialize()).status, "unavailable");
});

test("guest trials lock at the Worker deadline and cannot restart after sign-out", async () => {
  const mock = mockClient();
  let marker;
  const storage = { getItem: () => marker, setItem: (_key, value) => { marker = value; } };
  const requests = [];
  const fetchImpl = async (_url, options) => {
    const body = JSON.parse(options.body);
    requests.push(body);
    return Response.json({ step:"guest", remainingMs:body.allowStart ? 100 : 0 });
  };
  let expire;
  const expired = new Promise(resolve => { expire = resolve; });
  const account = createAccountSession(mock.client, { storage, fetchImpl, onState:state => {
    if (state.status === "guest-expired") expire();
  } });
  assert.equal((await account.initialize()).status, "guest");
  await expired;
  assert.equal(account.state.status, "guest-expired");
  await account.signOut();
  account.dispose();
  const next = createAccountSession(mock.client, { storage, fetchImpl });
  assert.equal((await next.initialize()).status, "guest-expired");
  assert.deepEqual(requests.map(request => request.allowStart), [true, false]);
  next.dispose();
});

test("product revocation clears product identity without provider logout or changing local work", async () => {
  const mock = mockClient({ session: { user: { id: "test-user", email: "test@example.test" } } });
  let verified = true;
  mock.client.rpc = async () => ({ data: verified, error: null });
  const project = { id: "unsaved", components: [{ instanceId: "resistor-1" }] };
  const original = JSON.stringify(project);
  const states = [];
  const account = createAccountSession(mock.client, { onState: state => states.push(state), storage: { setItem() {} } });
  await account.initialize();
  assert.equal(account.state.status, "signed-in");
  verified = false;
  assert.equal(await account.revalidate(), false);
  assert.equal(account.state.status, "account-required");
  assert.equal(account.state.user, null);
  assert.equal(states.at(-1).event, "PRODUCT_ACCESS_CHECK");
  assert.equal(mock.calls.some(call => call[0] === "signOut"), false);
  assert.equal(JSON.stringify(project), original);
  account.dispose();
});

test("a failed product access check fails closed and never changes provider authentication", async () => {
  const mock = mockClient({ session: { user: { id: "test-user" } } });
  mock.client.rpc = async () => ({ data: true, error: null });
  const account = createAccountSession(mock.client, { storage: { setItem() {} } });
  await account.initialize();
  mock.client.rpc = async () => ({ data: null, error: new Error("offline") });
  assert.equal(await account.revalidate(), false);
  assert.equal(account.state.status, "unavailable");
  assert.equal(mock.calls.some(call => call[0] === "signOut"), false);
  account.dispose();
});

test("concurrent action checks share one RPC and a stale read cannot restore signed-out access", async () => {
  const mock = mockClient({ session: { user: { id: "test-user" } } });
  let rpcCalls = 0;
  mock.client.rpc = async () => { rpcCalls++; return { data: true, error: null }; };
  const account = createAccountSession(mock.client, { storage: { setItem() {} } });
  await account.initialize();
  let finish;
  mock.client.auth.getSession = () => new Promise(resolve => { finish = resolve; });
  const first = account.revalidate();
  assert.equal(account.revalidate(), first);
  await account.signOut();
  finish({ data: { session: { user: { id: "test-user" } } }, error: null });
  assert.equal(await first, false);
  assert.equal(account.state.status, "account-required");
  assert.equal(rpcCalls, 1);
  account.dispose();
});

test("an older RPC cannot overwrite or authorize work after a new successful sign-in", async () => {
  const mock = mockClient({ session: { user: { id: "old-user" } } });
  mock.client.rpc = async () => ({ data: true, error: null });
  const account = createAccountSession(mock.client, { storage: { setItem() {} }, fetchImpl: async () => Response.json({ step:"signed-in", session:{ access_token:"new-test", refresh_token:"new-test" } }) });
  await account.initialize();
  let finishOld;
  mock.client.rpc = () => new Promise(resolve => { finishOld = resolve; });
  const stale = account.revalidate();
  await new Promise(resolve => setTimeout(resolve, 0));
  mock.client.rpc = async () => ({ data: true, error: null });
  const newSession=fixtureSession({access_token:"new-test",user:{id:"new-user"}});
  mock.client.auth.setSession = async () => {mock.client.auth.getSession=async()=>({data:{session:newSession},error:null});return {data:{session:newSession},error:null};};
  await account.verify("12345678");
  finishOld({ data: false, error: null });
  assert.equal(await stale, false);
  assert.equal(account.state.status, "signed-in");
  assert.equal(account.state.user.id, "new-user");
  account.dispose();
});

test('logout conceals authority before provider cleanup even when cleanup fails offline',async()=>{const mock=mockClient({session:{user:{id:'A',email:'a@example.test'}}});mock.client.rpc=async()=>({data:true,error:null});let reject;mock.client.auth.signOut=()=>new Promise((_,r)=>reject=r);const account=createAccountSession(mock.client);await account.initialize();assert.equal(account.state.status,'signed-in');const pending=account.signOut();assert.equal(account.state.status,'account-required');assert.equal(account.state.user,null);reject(new Error('offline'));await assert.rejects(pending,/offline/);assert.equal(account.state.status,'account-required');account.dispose();});


test('late verification cannot install a session after logout',async()=>{const mock=mockClient();let finish;const account=createAccountSession(mock.client,{storage:{getItem(){return '1'},setItem(){}},fetchImpl:async(_url,options)=>JSON.parse(options.body).step==='guest'?Response.json({step:'guest',remainingMs:0}):new Promise(resolve=>finish=resolve)});await account.initialize();const pending=account.verify('123456');await account.signOut();finish(Response.json({step:'signed-in',session:{access_token:'fixture',refresh_token:'fixture'}}));await assert.rejects(pending,/account-changed/);assert.equal(mock.calls.some(call=>call[0]==='setSession'),false);assert.equal(account.state.status,'account-required');account.dispose();});

test("only explicit consent for the verified owner signals a guest import", async () => {
  for (const email of [null, "other@example.test", "owner@example.test"]) {
    const mock = mockClient();
    mock.client.rpc = async () => ({ data: true, error: null });
    const account = createAccountSession(mock.client, {
      storage: { setItem() {} },
      fetchImpl: async () => Response.json({
        step: "signed-in", session: { access_token: "test", refresh_token: "test" }
      })
    });
    await account.verify("12345678", email ? user => user.email === email : undefined);
    assert.equal(account.state.event, email === "owner@example.test" ? "GUEST_IMPORT_VERIFIED" : "SIGNED_IN");
  }
});

test('retry delay is reported only when supplied by the account service', async () => {
  for (const value of ['45',null]) {
    const account=createAccountSession(mockClient().client,{fetchImpl:async()=>Response.json({},{
      status:429,headers:value?{'Retry-After':value}:{}
    })});
    await assert.rejects(account.begin('sign-in','a@example.test','fixture-password'),
      error=>error.message==='wait-and-retry'&&error.retryAfter===(value?45:undefined));
  }
});

test('offline logout survives peer refresh and reload until a new explicit verification', async () => {
  const values = new Map(), events = new EventTarget();
  const storage = {
    getItem:key=>values.get(key)??null,
    setItem(key,value){
      values.set(key,value);
      events.dispatchEvent(Object.assign(new Event('storage'),{key,newValue:value}));
    },
    removeItem:key=>values.delete(key)
  };
  const clients = [];
  const start = async () => {
    const {client}=mockClient({session:{user:{id:'A',email:'a@example.test'}}});
    client.rpc=async()=>({data:true});
    client.auth.signOut=async()=>{throw new Error('offline')};
    const account=createAccountSession(client,{storage,events,fetchImpl:async()=>Response.json({
      step:'signed-in',session:{access_token:'test',refresh_token:'test'}
    })});
    await account.initialize();
    clients.push(account);
    return account;
  };
  const first=await start(),peer=await start();
  assert.equal(peer.state.status,'signed-in');
  await assert.rejects(first.signOut(),/offline/);
  assert.equal(peer.state.user,null);
  await peer.resume();
  assert.equal(peer.state.status,'account-required');
  const reload=await start();
  assert.equal(reload.state.status,'account-required');
  assert.equal(reload.state.event,'LOGOUT_UNCONFIRMED');
  assert.equal(await reload.verify('123456'),'signed-in');
  assert.equal(reload.state.user.email,'owner@example.test');
  clients.forEach(account=>account.dispose());
});

test('without cookies a full store that only permits existing keys cannot resurrect the last member', async () => {
  const values = new Map([['adigun-simulator.guest-started.v1','1']]);
  const storage = {
    getItem:key=>values.get(key)??null,
    setItem(key,value){
      if (!values.has(key)) throw new DOMException('Full','QuotaExceededError');
      values.set(key,value);
    },removeItem:key=>values.delete(key)
  };
  const {client}=mockClient({session:{user:{id:'A'}}});
  client.rpc=async()=>({data:true});
  client.auth.signOut=async()=>{throw new Error('offline')};
  const first=createAccountSession(client,{storage});
  await first.initialize();
  assert.equal(first.state.status,'signed-in');
  await assert.rejects(first.signOut(),/offline/);
  const reopened=createAccountSession(client,{storage});
  assert.equal((await reopened.initialize()).status,'account-required');
  assert.equal(reopened.state.user,null);
});

test('successful offline-marker fallback reports completion and still prevents stale restoration', async () => {
  const values = new Map([['adigun-simulator.guest-started.v1','1']]);
  const storage = {
    getItem:key=>values.get(key)??null,
    setItem(key,value){
      if (!values.has(key)) throw new DOMException('Full','QuotaExceededError');
      values.set(key,value);
    },removeItem:key=>values.delete(key)
  };
  const {client}=mockClient({session:{user:{id:'A'}}});
  client.rpc=async()=>({data:true});
  const first=createAccountSession(client,{storage});
  await first.initialize();
  await first.signOut();
  assert.equal(first.state.event,'SIGNED_OUT');
  assert.equal((await createAccountSession(client,{storage}).initialize()).user,null);
});
