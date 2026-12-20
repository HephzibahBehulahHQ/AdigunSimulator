import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountProjectScope, LEGACY_DEVICE_PROJECT_KEY, deviceProjectNamespace } from '../js/account-project-scope.mjs';
import { createEmptyProject, createProject, serializeProject } from '../js/core.mjs';
import { createProjectSession } from '../js/project-session.mjs';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
function setup() { const values = new Map(); return { values, storage:{ getItem:key=>values.get(key)??null, setItem:(key,value)=>values.set(key,value) } }; }
const member=id=>({status:'signed-in',user:{id}});
test('account namespace is based on stable ID, quarantines unassigned legacy data and separates saved keys and recent databases',()=>{
 const {storage,values}=setup();values.set(LEGACY_DEVICE_PROJECT_KEY,'legacy guest');const scope=createAccountProjectScope({storage});
 const guestKey=scope.savedKey,guestDB=scope.recentDatabase;scope.transition(member('A'));const aKey=scope.savedKey,aDB=scope.recentDatabase;
 assert.equal(scope.readDraft(),null);assert.equal(scope.readDraft({guestImport:true}),null);
 storage.setItem(aKey,'A private');scope.transition(member('B'));assert.notEqual(scope.savedKey,aKey);assert.notEqual(scope.recentDatabase,aDB);assert.notEqual(scope.recentDatabase,guestDB);assert.equal(storage.getItem(scope.savedKey),null);
 scope.transition(member('A'));assert.equal(storage.getItem(scope.savedKey),'A private');assert.equal(values.get(LEGACY_DEVICE_PROJECT_KEY),'legacy guest');assert.notEqual(guestKey,LEGACY_DEVICE_PROJECT_KEY);assert.equal(deviceProjectNamespace('a/b'),'user:a%2Fb');
});
test('old-owner draft is preserved without adoption by the next owner, including offline/quota failures',()=>{
 for(const failing of [false,true]){const {storage}=setup();if(failing)storage.setItem=()=>{throw Error('quota')};const scope=createAccountProjectScope({storage});scope.transition(member('A'));const result=scope.transition(member('B'),'A unsaved');assert.equal(result.persisted,!failing);assert.equal(scope.readDraft(),null);scope.transition(member('A'));assert.equal(scope.readDraft(),'A unsaved');}
});
test('an account transition invalidates queued local actions and the actual canvas reset cancels simulations and history',()=>{
 const {storage}=setup();const scope=createAccountProjectScope({storage});scope.transition(member('A'));const current=scope.capture();let cancelled=false;const state={project:createProject(),dirty:true,activeSimulation:{cancel(){cancelled=true}},history:['private A'],future:['private A']};const session=createProjectSession(state,{storage:()=>storage});const oldLoad=session.beginLoad();scope.transition(member('B'),serializeProject(state.project));session.reset();assert.equal(current(),false);assert.equal(oldLoad(),false);assert.equal(cancelled,true);assert.equal(state.project.components.length,0);assert.deepEqual(state.history,[]);assert.deepEqual(state.future,[]);assert.equal(scope.readDraft(),null);
});
test('delayed A recent list cannot populate or open a dialog after B signs in',async()=>{
 const source=await readFile(new URL('../app.js',import.meta.url),'utf8');const start=source.indexOf('async function openRecentProjectsDialog()');const end=source.indexOf('async function removeSelectedRecentProject()',start);const {storage}=setup();const scope=createAccountProjectScope({storage});scope.transition(member('A'));let resolve,populated=false,opened=false;const run=runInNewContext(source.slice(start,end)+'\nopenRecentProjectsDialog',{accountProjectScope:scope,recentProjects:{list:()=>new Promise(r=>resolve=r)},populateRecentProjectPicker(){populated=true},$:()=>({showModal(){opened=true}}),showDialog(){throw Error('unexpected')},t:key=>key});const pending=run();scope.transition(member('B'));resolve([{name:'private A'}]);await pending;assert.equal(populated,false);assert.equal(opened,false);
});
test('guest drafts remain explicit imports; loading and token refresh do not change owner or consume drafts',()=>{const {storage}=setup();const scope=createAccountProjectScope({storage});scope.transition({...member('A'),event:'GUEST_IMPORT_VERIFIED'},'guest edit');const ticket=scope.capture();scope.transition({status:'loading'});assert.equal(scope.owner,'A');assert.equal(ticket(),true);scope.transition(member('A'));assert.equal(scope.readDraft(),null);assert.equal(scope.readDraft({guestImport:true}),'guest edit');assert.equal(scope.readDraft({guestImport:true}),'guest edit');});

test('delayed A Recent get cannot install its project into B native canvas',async()=>{
 const source=await readFile(new URL('../app.js',import.meta.url),'utf8');const start=source.indexOf('async function openSelectedRecentProject()'),end=source.indexOf('function saveLocal()',start);const {storage}=setup();const scope=createAccountProjectScope({storage});scope.transition(member('A'));const privateProject=createProject();const state={project:createEmptyProject(),dirty:false};const session=createProjectSession(state,{storage:()=>storage});let resolve,installed=false;
 const run=runInNewContext(source.slice(start,end)+'\nopenSelectedRecentProject',{accountProjectScope:scope,$:()=>({value:'private-A',close(){}}),recentProjects:{get:()=>new Promise(r=>resolve=r)},projectSession:{beginLoad:()=>session.beginLoad(),reset(){installed=true}},parseProject:JSON.parse,componentPropertiesUi:{resetSession(){}},confirmDiscardChanges:async()=>true,log(){},showDialog(){throw Error('unexpected')},t:key=>key});const pending=run();scope.transition(member('B'));session.reset();resolve({serialized:serializeProject(privateProject)});await pending;assert.equal(installed,false);assert.equal(state.project.components.length,0);
});
test('delayed A Recent deletion cannot prompt or delete after B owns the UI',async()=>{
 const source=await readFile(new URL('../app.js',import.meta.url),'utf8');const start=source.indexOf('async function removeSelectedRecentProject()'),end=source.indexOf('async function openSelectedRecentProject()',start);const {storage}=setup();const scope=createAccountProjectScope({storage});scope.transition(member('A'));let resolve,deleted=false,prompted=false;
 const run=runInNewContext(source.slice(start,end)+'\nremoveSelectedRecentProject',{accountProjectScope:scope,$:()=>({value:'private-A'}),recentProjects:{get:()=>new Promise(r=>resolve=r),async delete(){deleted=true}},confirm(){prompted=true;return true},showDialog(){throw Error('unexpected')},t:key=>key});const pending=run();scope.transition(member('B'));resolve({id:'private-A',name:'A private name'});await pending;assert.equal(prompted,false);assert.equal(deleted,false);
});

 test('same normal browser A logout to B cannot restore or import A guest/private drafts, and A can recover only its own',()=>{
  const {storage}=setup();const scope=createAccountProjectScope({storage});scope.transition({...member('A'),event:'GUEST_IMPORT_VERIFIED'},'A guest work');const aKey=scope.savedKey,aRecent=scope.recentDatabase,ticket=scope.capture();
  scope.transition({status:'account-required'},'A private work');scope.transition(member('B'));
  assert.equal(scope.readDraft(),null);assert.equal(scope.readDraft({guestImport:true}),null);assert.notEqual(scope.savedKey,aKey);assert.notEqual(scope.recentDatabase,aRecent);
  scope.transition({status:'account-required'});scope.transition(member('A'));assert.equal(scope.readDraft(),'A private work');assert.equal(scope.readDraft({guestImport:true}),'A guest work');assert.equal(ticket(),false);
 });
 test('guest expiry and BFCache suspension invalidate active work without exposing an unassigned legacy draft',()=>{
  const {storage}=setup();const scope=createAccountProjectScope({storage});const ticket=scope.capture();assert.equal(scope.transition({status:'guest-expired'},'current guest').changed,true);assert.equal(ticket(),false);
  scope.transition({...member('A'),event:'GUEST_IMPORT_VERIFIED'});assert.equal(scope.readDraft({guestImport:true}),'current guest');scope.checkpoint('A checkpoint');const active=scope.capture();assert.equal(scope.transition({status:'loading',event:'BFCACHE_REVALIDATE'},'A current').changed,true);assert.equal(active(),false);assert.equal(scope.readDraft({guestImport:true}),null);scope.transition(member('B'));assert.equal(scope.readDraft(),null);assert.equal(scope.readDraft({guestImport:true}),null);
 });
 test('claimed guest continuity cannot be resurrected through a later tab/session namespace',()=>{
  const {storage}=setup();const sessionValues=new Map();const sessionStorage={getItem:k=>sessionValues.get(k),setItem:(k,v)=>sessionValues.set(k,v)};let id=0;const options={storage,sessionStorage,newGuestId:()=>String(++id)};
  const first=createAccountProjectScope(options);const originalSession=[...sessionValues.values()][0];first.transition({...member('A'),event:'GUEST_IMPORT_VERIFIED'},'bound A draft');for(const k of sessionValues.keys())sessionValues.set(k,originalSession);
  const second=createAccountProjectScope(options);second.transition(member('B'));assert.equal(second.readDraft({guestImport:true}),null);assert.equal(second.readDraft(),null);
 });
test('even a forced duplicate nonce cannot reassign continuity claimed by first verified owner',()=>{const {storage}=setup();const sessionValues=new Map();const sessionStorage={getItem:k=>sessionValues.get(k),setItem:(k,v)=>sessionValues.set(k,v)};const options={storage,sessionStorage,newGuestId:()=> 'forced-shared-guest-nonce'};const first=createAccountProjectScope(options);const copiedTab=createAccountProjectScope(options);first.checkpoint('A pending guest');first.transition({...member('A'),event:'GUEST_IMPORT_VERIFIED'});copiedTab.transition({...member('B'),event:'GUEST_IMPORT_VERIFIED'},'stale A guest canvas');assert.equal(copiedTab.readDraft({guestImport:true}),null);first.transition({status:'account-required'});first.transition(member('A'));assert.equal(first.readDraft({guestImport:true}),'A pending guest');});

test('cloned guest sessionStorage never shares saved, Recent or recovery scope before first claim',()=>{
 const {storage}=setup(),sessionA=new Map();let sequence=0;
 const make=session=>createAccountProjectScope({storage,sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v)},newGuestId:()=>`document-guest-${++sequence}`});
 const first=make(sessionA);storage.setItem(first.savedKey,'A guest saved project');first.checkpoint('A guest recovery');const clone=make(new Map(sessionA));
 assert.notEqual(clone.savedKey,first.savedKey);assert.notEqual(clone.recentDatabase,first.recentDatabase);assert.equal(storage.getItem(clone.savedKey),null);assert.equal(clone.readDraft(),null);
 clone.transition(member('B'));assert.equal(clone.readDraft({guestImport:true}),null);first.transition({...member('A'),event:'GUEST_IMPORT_VERIFIED'});assert.equal(first.readDraft({guestImport:true}),'A guest recovery');
 assert.equal(storage.getItem(first.savedKey),null);first.transition({status:'account-required'});first.transition(member('A'));assert.equal(first.readDraft({guestImport:true}),'A guest recovery');
});
test('reload quarantines historical guest bytes but preserves verified member saved and recovery namespaces',()=>{
 const {storage}=setup(),session=new Map();let sequence=0;const options={storage,sessionStorage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v)},newGuestId:()=>`document-guest-${++sequence}`};
 const first=createAccountProjectScope(options),guestKey=first.savedKey;storage.setItem(guestKey,'quarantined guest saved');first.checkpoint('quarantined guest recovery');
 const second=createAccountProjectScope(options);assert.notEqual(second.savedKey,guestKey);assert.equal(second.readDraft(),null);assert.equal(storage.getItem(guestKey),'quarantined guest saved');
 first.transition(member('A'));const memberKey=first.savedKey;storage.setItem(memberKey,'A saved');first.checkpoint('A recovery');second.transition(member('A'));assert.equal(second.savedKey,memberKey);assert.equal(storage.getItem(second.savedKey),'A saved');assert.equal(second.readDraft(),'A recovery');
});
test('peer login, restored member and sign-in without consent cannot claim guest work',()=>{
 for(const event of ['SIGNED_IN','INITIAL_SESSION','TOKEN_REFRESHED']){
  const {storage}=setup();
  const scope=createAccountProjectScope({storage});
  scope.checkpoint('unassigned circuit');
  scope.transition({...member('B'),event},'unassigned circuit');
  assert.equal(scope.readDraft({guestImport:true}),null);
  assert.equal(scope.readDraft(),null);
 }
});

test('guest offer stays in this document and is consumed only by the intended account',()=>{
  const {storage,values}=setup();
  const scope=createAccountProjectScope({storage});
  scope.transition({...member('A'),event:'GUEST_IMPORT_VERIFIED'},'only in guest');
  const copies=[...values].filter(([,v])=>v==='only in guest');assert.equal(copies.length,1);assert.match(copies[0][0],/draft[.]guest:/);
  const restored=createAccountProjectScope({storage});
  restored.transition(member('A'));
  assert.equal(restored.readDraft({guestImport:true}),null);
  scope.transition(member('B'));
  scope.finishGuestImport('only in guest');
  scope.transition(member('A'));
  assert.equal(scope.readDraft({guestImport:true}),'only in guest');
  scope.finishGuestImport('only in guest');
  assert.equal(scope.readDraft({guestImport:true}),null);
});
