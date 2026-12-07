import {test} from 'node:test';
import assert from 'node:assert/strict';
import {menuViewportBox} from '../js/studio-menu-viewport.mjs';
for(const width of [320,390,768,1280])test(`native menu stays reachable at${width}x568`,()=>{const b=menuViewportBox({left:width-40,bottom:112},{width,height:568},1200);assert.ok(b.left>=8);assert.ok(b.left+b.width<=width-8);assert.ok(b.top>=8);assert.ok(b.top+b.maxHeight<=568-48);assert.ok(b.maxHeight>=100)});
test('short menus preserve their native anchor when space exists',()=>{const b=menuViewportBox({left:40,bottom:100},{width:1280,height:700},100);assert.equal(b.left,40);assert.equal(b.top,104)});
import {installShortOutputPanel} from '../js/studio-menu-viewport.mjs';
function outputFixture(short=true){
  const listeners={},keys={},query={matches:short,addEventListener:(name,fn)=>{listeners[name]=fn}},panel={dataset:{},prepend(button){this.close=button}},button={dataset:{},addEventListener(name,fn){this[name]=fn}},document={querySelector:()=>panel,createElement:()=>button,addEventListener:(name,fn)=>{listeners[name]=fn}},window={matchMedia:()=>query,addEventListener:(name,fn)=>{keys[name]=fn}};
  installShortOutputPanel(document,window,key=>key==='close'?'Schließen':key);
  return{listeners,keys,query,panel,button};
}
test('short-screen native Run opens readable output and Close returns focus',()=>{const f=outputFixture();let focused=0;f.listeners.click({target:{closest:()=>({focus:()=>focused++})}});assert.equal(f.panel.dataset.shortExpanded,'true');assert.equal(f.button.textContent,'Schließen');f.button.click();assert.equal(f.panel.dataset.shortExpanded,'false');assert.equal(focused,1)});
test('Escape and a taller viewport close the temporary output panel',()=>{const f=outputFixture();let focused=0;f.listeners.click({target:{closest:()=>({focus:()=>focused++})}});f.keys.keydown({key:'Escape'});assert.equal(f.panel.dataset.shortExpanded,'false');assert.equal(focused,1);f.listeners.click({target:{closest:()=>({focus(){}})}});f.query.matches=false;f.listeners.change();assert.equal(f.panel.dataset.shortExpanded,'false')});
test('ordinary-height Studio retains its native inline output behavior',()=>{const f=outputFixture(false);f.listeners.click({target:{closest:()=>({focus(){}})}});assert.notEqual(f.panel.dataset.shortExpanded,'true')});
