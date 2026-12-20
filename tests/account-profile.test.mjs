import test from 'node:test';
import assert from 'node:assert/strict';
import { createAccountProfileStore, validateAvatar, PROFILE_TABLE, AVATAR_BUCKET } from '../js/account-profile.mjs';
import { ACCOUNT_PROFILE_ENABLED, createAccountProfileUi } from '../js/account-profile-ui.mjs';
const image=()=>new Blob([Uint8Array.from([137,80,78,71,13,10,26,10,0,0,0,0])],{type:'image/png'});
function fixture(){const calls=[];let owner='A';const rows=new Map();const client={from(table){assert.equal(table,PROFILE_TABLE);const q={id:null,row:null,select(){return q},eq(_key,id){q.id=id;return q},async maybeSingle(){calls.push(['read',q.id]);return {data:rows.get(q.id)||null}},upsert(row){q.row=row;calls.push(['write',row]);return q},async single(){const result={...q.row,updated_at:'2026-01-01'};rows.set(result.user_id,result);return {data:result}}};return q},storage:{from(bucket){assert.equal(bucket,AVATAR_BUCKET);return {async upload(path,_file,options){calls.push(['upload',path,options]);return {data:{path}}},async download(path){calls.push(['download',path]);return {data:image()}}}}}};const store=createAccountProfileStore(client,{getUserId:()=>owner,verifyAccess:async()=>true,randomId:()=> 'test-image'});return {store,client,calls,rows,setOwner:id=>owner=id};}
test('profile candidate is disabled by default and absent legacy markup does not create a fake service',()=>{assert.equal(ACCOUNT_PROFILE_ENABLED,false);assert.equal(createAccountProfileUi({document:{querySelector:()=>null}}),null)});
test('profile loads only the current stable owner and downloads only an owned private avatar',async()=>{const f=fixture();f.rows.set('A',{user_id:'A',display_name:'Isaac',avatar_path:'A/a.png'});const p=await f.store.load();assert.equal(p.display_name,'Isaac');assert.ok(p.avatarBlob instanceof Blob);assert.deepEqual(f.calls,[['read','A'],['download','A/a.png']]);f.setOwner('B');assert.equal((await f.store.load()).display_name,'');assert.equal(f.calls.at(-1)[1],'B');});
test('foreign avatar paths are not downloaded even in a malformed profile response',async()=>{const f=fixture();f.rows.set('A',{user_id:'A',display_name:'A',avatar_path:'B/private.png'});assert.equal((await f.store.load()).avatarBlob,null);assert.equal(f.calls.some(c=>c[0]==='download'),false)});
test('explicit save writes the stable owner and confirms durable row acknowledgement',async()=>{const f=fixture();const p=await f.store.save({displayName:'  Isaac  '});assert.equal(p.user_id,'A');assert.equal(p.display_name,'Isaac');assert.deepEqual(f.calls,[['write',{user_id:'A',display_name:'Isaac'}]])});
test('avatar upload uses an owned private path without overwriting existing objects',async()=>{const f=fixture();await f.store.save({displayName:'A',avatarFile:image()});assert.equal(f.calls[0][0],'upload');assert.equal(f.calls[0][1],'A/test-image.png');assert.equal(f.calls[0][2].upsert,false);assert.equal(f.calls[1][1].avatar_path,'A/test-image.png')});
test('invalid names, oversized images, spoofed MIME and SVG cannot send storage/database writes',async()=>{const f=fixture();await assert.rejects(f.store.save({displayName:' '}),/invalid-name/);await assert.rejects(validateAvatar(new Blob(['<svg>script</svg>'],{type:'image/svg+xml'})),/invalid-image/);await assert.rejects(validateAvatar(new Blob(['not a PNG image'],{type:'image/png'})),/invalid-image/);await assert.rejects(validateAvatar(new Blob([new Uint8Array(2*1024*1024+1)],{type:'image/png'})),/invalid-image/);assert.equal(f.calls.length,0)});
test('account change during avatar validation cannot save A display name into B',async()=>{const f=fixture();let finish;const file={type:'image/png',size:12,slice(){return {arrayBuffer:()=>new Promise(r=>finish=r)}}};const pending=f.store.save({displayName:'A private name',avatarFile:file});f.setOwner('B');finish(await image().arrayBuffer());await assert.rejects(pending,/account-changed/);assert.equal(f.calls.length,0)});
test('account change during upload cannot write stale profile metadata into the next account',async()=>{const f=fixture();let finish;f.client.storage.from=()=>({upload:()=>new Promise(r=>finish=r)});const pending=f.store.save({displayName:'A',avatarFile:image()});await new Promise(r=>setImmediate(r));f.setOwner('B');finish({data:{path:'A/test-image.png'}});await assert.rejects(pending,/account-changed/);assert.equal(f.calls.some(c=>c[0]==='write'),false)});
test('provider denial never returns a synthetic saved profile',async()=>{const f=fixture();f.client.from=()=>({upsert(){return this},select(){return this},async single(){return {error:{message:'missing table'}}}});await assert.rejects(f.store.save({displayName:'A'}),/profile-unavailable/)});
test('a late authenticated download cannot leave an avatar with another owner',async()=>{
  const f=fixture();
  f.rows.set('A',{user_id:'A',display_name:'Isaac',avatar_path:'A/a.png'});
  f.client.storage.from=()=>({async download(){ f.setOwner('B'); return {data:image()}; }});
  await assert.rejects(f.store.load(),/profile-account-changed/);
});
test('a failed image request leaves the name available without an image URL',async()=>{
  const f=fixture();
  f.rows.set('A',{user_id:'A',display_name:'Isaac',avatar_path:'A/a.png'});
  f.client.storage.from=()=>({async download(){return {error:new Error('unavailable')}}});
  const result=await f.store.load();
  assert.equal(result.display_name,'Isaac');
  assert.equal(result.avatarBlob,null);
  assert.equal('avatar_url' in result,false);
});
