import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountProjectScope, LEGACY_DEVICE_PROJECT_KEY, deviceProjectNamespace } from '../js/account-project-scope.mjs';
import { createEmptyProject, createProject, serializeProject } from '../js/core.mjs';
import { createProjectSession } from '../js/project-session.mjs';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
function setup() { const values = new Map(); return { values, storage:{ getItem:key=>values.get(key)??null, setItem:(key,value)=>values.set(key,value) } }; }
const member=id=>({status:'signed-in',user:{id}});
test('account namespace is based on stable ID, leaves legacy data guest-only and separates saved keys and recent databases',()=>{
 const {storage,values}=setup();values.set(LEGACY_DEVICE_PROJECT_KEY,'legacy guest');const scope=createAccountProjectScope({storage});
 const guestKey=scope.savedKey,guestDB=scope.recentDatabase;scope.transition(member('A'));const aKey=scope.savedKey,aDB=scope.recentDatabase;
 assert.equal(scope.readDraft(),null);assert.equal(scope.readDraft({guestImport:true}),'legacy guest');
 storage.setItem(aKey,'A private');scope.transition(member('B'));assert.notEqual(scope.savedKey,aKey);assert.notEqual(scope.recentDatabase,aDB);assert.notEqual(scope.recentDatabase,guestDB);assert.equal(storage.getItem(scope.savedKey),null);
 scope.transition(member('A'));assert.equal(storage.getItem(scope.savedKey),'A private');assert.equal(values.get(guestKey),'legacy guest');assert.equal(deviceProjectNamespace('a/b'),'user:a%2Fb');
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
test('guest drafts remain explicit imports; loading and token refresh do not change owner or consume drafts',()=>{const {storage}=setup();const scope=createAccountProjectScope({storage});scope.transition(member('A'),'guest edit');const ticket=scope.capture();scope.transition({status:'loading'});assert.equal(scope.owner,'A');assert.equal(ticket(),true);scope.transition(member('A'));assert.equal(scope.readDraft(),null);assert.equal(scope.readDraft({guestImport:true}),'guest edit');assert.equal(scope.readDraft({guestImport:true}),'guest edit');});

test('delayed A Recent get cannot install its project into B native canvas',async()=>{
 const source=await readFile(new URL('../app.js',import.meta.url),'utf8');const start=source.indexOf('async function openSelectedRecentProject()'),end=source.indexOf('function saveLocal()',start);const {storage}=setup();const scope=createAccountProjectScope({storage});scope.transition(member('A'));const privateProject=createProject();const state={project:createEmptyProject(),dirty:false};const session=createProjectSession(state,{storage:()=>storage});let resolve,installed=false;
 const run=runInNewContext(source.slice(start,end)+'\nopenSelectedRecentProject',{accountProjectScope:scope,$:()=>({value:'private-A',close(){}}),recentProjects:{get:()=>new Promise(r=>resolve=r)},projectSession:{beginLoad:()=>session.beginLoad(),reset(){installed=true}},parseProject:JSON.parse,componentPropertiesUi:{resetSession(){}},confirmDiscardChanges:async()=>true,log(){},showDialog(){throw Error('unexpected')},t:key=>key});const pending=run();scope.transition(member('B'));session.reset();resolve({serialized:serializeProject(privateProject)});await pending;assert.equal(installed,false);assert.equal(state.project.components.length,0);
});
test('delayed A Recent deletion cannot prompt or delete after B owns the UI',async()=>{
 const source=await readFile(new URL('../app.js',import.meta.url),'utf8');const start=source.indexOf('async function removeSelectedRecentProject()'),end=source.indexOf('async function openSelectedRecentProject()',start);const {storage}=setup();const scope=createAccountProjectScope({storage});scope.transition(member('A'));let resolve,deleted=false,prompted=false;
 const run=runInNewContext(source.slice(start,end)+'\nremoveSelectedRecentProject',{accountProjectScope:scope,$:()=>({value:'private-A'}),recentProjects:{get:()=>new Promise(r=>resolve=r),async delete(){deleted=true}},confirm(){prompted=true;return true},showDialog(){throw Error('unexpected')},t:key=>key});const pending=run();scope.transition(member('B'));resolve({id:'private-A',name:'A private name'});await pending;assert.equal(prompted,false);assert.equal(deleted,false);
});
