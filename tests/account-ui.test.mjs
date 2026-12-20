import test from "node:test";
import assert from "node:assert/strict";
import { createAccountUi } from "../js/account-ui.mjs";

class Element {
  constructor() { this.hidden = false; this.disabled = false; this.required = false; this.dataset = {}; this.listeners = {}; }
  addEventListener(type, listener) { this.listeners[type] = listener; }
  setAttribute(name, value) { this[name] = value; }
  focus() { this.focused = true; }
  click() { this.listeners.click?.({ preventDefault() {} }); }
  showModal() { this.open = true; }
  close() { this.open = false; }
}

test("opening the account panel refreshes its session and cloud controls from the current auth state", async () => {
  const selectors = [
    "#account-status", "#account-dialog", "#account-form", "#account-email", "#account-password",
    "#account-password-row", "#account-password-confirm-row", "#account-password-confirm", "#account-code-row", "#account-code", "#account-submit",
    "#account-mode-toggle", "#account-forgot", "#account-session", "#account-session-email",
    "#account-sign-out", "#account-cloud-save", "#account-cloud-manage", "#account-message"
  ];
  const elements = new Map(selectors.map(selector => [selector, new Element()]));
  const close = new Element();
  elements.get("#account-dialog").querySelector = selector => selector === "[data-account-close]" ? close : null;
  const document = { querySelector: selector => elements.get(selector) };
  let current = { status: "guest", user: null };
  const requests = [];
  const account = {
    get state() { return current; },
    async begin(...args) { requests.push(args); },
    async verify(code) { requests.push(code); return "registered"; }
  };

  createAccountUi({ document, account, translate: (_locale, key) => key, getLocale: () => "en" });
  elements.get("#account-status").click();
  elements.get("#account-mode-toggle").click();
  elements.get("#account-email").value = "owner@example.test";
  elements.get("#account-password").value = "correct horse battery staple";
  elements.get("#account-password-confirm").value = "correct horse battery staple";
  const submit = elements.get("#account-form").listeners.submit;
  await submit({ preventDefault() {} });
  assert.equal(requests[0][0], "register");
  assert.equal(elements.get("#account-code-row").hidden, false);
  assert.equal(elements.get("#account-password").value, "");
  elements.get("#account-code").value = "12345678";
  await submit({ preventDefault() {} });
  assert.equal(requests[1], "12345678");
  assert.equal(elements.get("#account-code-row").hidden, true);
  assert.equal(elements.get("#account-message").textContent, "accountRegistrationVerified");
  elements.get("#account-dialog").close();

  current = { status: "signed-in", user: { email: "owner@example.test" } };
  elements.get("#account-status").click();

  assert.equal(elements.get("#account-status").dataset.authState, "signed-in");
  assert.equal(elements.get("#account-session").hidden, false);
  assert.equal(elements.get("#account-session-email").textContent, "owner@example.test");
  assert.equal(elements.get("#account-form").hidden, true);
  assert.equal(elements.get("#account-cloud-save").hidden, false);
  assert.equal(elements.get("#account-cloud-manage").hidden, false);
});

test("closing and reopening the popup preserves the current email challenge without sending another email", async () => {
  const selectors = ["#account-status", "#account-dialog", "#account-form", "#account-email", "#account-password", "#account-password-row", "#account-password-confirm-row", "#account-password-confirm", "#account-code-row", "#account-code", "#account-submit", "#account-mode-toggle", "#account-forgot", "#account-session", "#account-session-email", "#account-sign-out", "#account-cloud-save", "#account-cloud-manage", "#account-message"];
  const elements = new Map(selectors.map(selector => [selector, new Element()]));
  const close = new Element(); elements.get("#account-dialog").querySelector = () => close;
  let requests = 0;
  createAccountUi({document:{querySelector:s=>elements.get(s)}, account:{state:{status:"guest"},async begin(){requests++}}, translate:(_,k)=>k,getLocale:()=>"en"});
  elements.get("#account-status").click(); elements.get("#account-email").value="owner@example.test"; elements.get("#account-password").value="correct horse battery staple";
  await elements.get("#account-form").listeners.submit({preventDefault(){}});
  assert.equal(requests,1); elements.get("#account-code").value="123"; close.click(); elements.get("#account-status").click();
  assert.equal(elements.get("#account-code-row").hidden,false); assert.equal(elements.get("#account-code").value,"123"); assert.equal(elements.get("#account-email").disabled,true); assert.equal(requests,1);
});

test("cancelled unsaved-work confirmation does not sign out or clear the working account", async () => {
 const selectors=["#account-status", "#account-dialog", "#account-form", "#account-email", "#account-password", "#account-password-row", "#account-password-confirm-row", "#account-password-confirm", "#account-code-row", "#account-code", "#account-submit", "#account-mode-toggle", "#account-forgot", "#account-session", "#account-session-email", "#account-sign-out", "#account-cloud-save", "#account-cloud-manage", "#account-message"];
 const elements=new Map(selectors.map(s=>[s,new Element()]));elements.get("#account-dialog").querySelector=()=>new Element();let signedOut=false;
 createAccountUi({document:{querySelector:s=>elements.get(s)},account:{state:{status:"signed-in",user:{id:"A"}},async signOut(){signedOut=true}},translate:(_,k)=>k,getLocale:()=>"en",beforeSignOut:async()=>false});
 await elements.get("#account-sign-out").listeners.click();assert.equal(signedOut,false);assert.equal(elements.get("#account-sign-out").disabled,false);
});

test('guest consent applies only to the same interactive sign-in, and closing cancels it', async () => {
  for (const [chosen, interrupted, verifiedEmail, expected] of [
    [true, false, 'a@example.test', true],
    [false, false, 'a@example.test', false],
    [true, true, 'a@example.test', false],
    [true, false, 'b@example.test', false],
  ]) {
    const elements = new Map();
    const get = selector => {
      if (!elements.has(selector)) elements.set(selector,new Element());
      return elements.get(selector);
    };
    const dialog = get('#account-dialog');
    dialog.querySelector = get;
    let permitted;
    const account = {
      state:{status:'guest'}, async begin(){},
      async verify(_code, consent) {
        permitted = consent({email:verifiedEmail});
        return 'signed-in';
      }
    };
    createAccountUi({document:{querySelector:get},account,translate:(_,key)=>key,getLocale:()=>'en'});
    get('#account-status').click();
    get('#account-email').value = 'a@example.test';
    get('#account-import-choice').checked = chosen;
    const submit = () => get('#account-form').listeners.submit({preventDefault(){}});
    await submit();
    if (interrupted) {
      dialog.close();
      dialog.listeners.close();
      get('#account-status').click();
    }
    get('#account-code').value = '123456';
    await submit();
    assert.equal(permitted,expected);
  }
});

test('own SDK sign-in notification retains opt-in but a peer event cancels it', async () => {
  const {createAccountSession} = await import('../js/account-auth.mjs');
  for (const peer of [false,true]) {
    const nodes = new Map();
    const get = selector => {
      if (!nodes.has(selector)) nodes.set(selector,new Element());
      return nodes.get(selector);
    };
    get('#account-dialog').querySelector = get;
    let notify, ui, installed=null;
    const user = {id:'owner',email:'a@example.test'};
    const client = {
      auth:{
        onAuthStateChange(cb){notify=cb;return {data:{subscription:{}}};},
        async getSession(){return {data:{session:installed}};},
        async setSession(session){
          installed={...session,user};
          notify('SIGNED_IN',installed);
          if(peer) notify('SIGNED_OUT',null);
          return {data:{session:{...session,user}}};
        }
      },
      rpc:async()=>({data:true})
    };
    const account=createAccountSession(client,{
      storage:{getItem(){return '1'},setItem(){}},
      sessionInfo:async()=>({userId:user.id,sessionEpoch:'fixture-session',serverNow:1,expiresAt:1001}),
      onState:state=>ui.renderState(state),
      fetchImpl:async(_,init)=>{
        const step=JSON.parse(init.body).step;
        return Response.json(step==='guest'?{step:'guest',remainingMs:0}:step==='begin'?{step:'verify'}:{step:'signed-in',session:{access_token:'test-only'}});
      }
    });
    ui=createAccountUi({document:{querySelector:get},account,translate:(_,key)=>key,getLocale:()=>'en'});
    await account.initialize();
    get('#account-status').click();
    get('#account-email').value=user.email;
    get('#account-import-choice').checked=true;
    const submit=()=>get('#account-form').listeners.submit({preventDefault(){}});
    await submit();
    get('#account-code').value='123456';
    await submit();
    if(peer) assert.notEqual(account.state.status,'signed-in');
    else assert.equal(account.state.event,'GUEST_IMPORT_VERIFIED');
  }
});
