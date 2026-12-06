import test from 'node:test';
import assert from 'node:assert/strict';
import {createVoltageDividerProject,runSupportedAnalysis} from '../js/core.mjs';
import {dividerConservation,dividerConservationPresentation} from '../js/divider-conservation.mjs';
const evaluate=(settings={})=>{const project=createVoltageDividerProject(settings);return {project,analysis:runSupportedAnalysis(project)}};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,`${a} != ${b}`);
test('native default divider exposes signed KVL and SI power conservation without mutating project',()=>{
 const {project,analysis}=evaluate();const before=JSON.stringify(project);const e=dividerConservation(project,analysis);
 close(e.currentA,.003);close(e.upperDropV,3);close(e.lowerDropV,6);close(e.upperPowerW,.009);close(e.lowerPowerW,.018);close(e.suppliedPowerW,.027);close(e.voltageResidualV,0);close(e.powerResidualW,0);assert.equal(JSON.stringify(project),before);
});
test('doubling both physical resistor values retains voltage division and halves current and power',()=>{
 const a=evaluate(),b=evaluate({upperResistanceValue:'2 kΩ',lowerResistanceValue:'4 kΩ'});const x=dividerConservation(a.project,a.analysis),y=dividerConservation(b.project,b.analysis);
 close(y.upperDropV,x.upperDropV);close(y.lowerDropV,x.lowerDropV);close(y.currentA,x.currentA/2);close(y.upperPowerW,x.upperPowerW/2);close(y.lowerPowerW,x.lowerPowerW/2);
});
test('reversed and zero supplies preserve signed drops and nonnegative dissipation',()=>{
 for(const sourceValue of ['-9 V','0 V']){const {project,analysis}=evaluate({sourceValue});const e=dividerConservation(project,analysis);assert.ok(e);assert.ok(e.upperPowerW>=0&&e.lowerPowerW>=0);close(e.voltageResidualV,0);close(e.powerResidualW,0);if(sourceValue==='-9 V'){close(e.currentA,-.003);close(e.upperDropV,-3);close(e.lowerDropV,-6)}else close(e.suppliedPowerW,0)}
});
test('native component edits invalidate stale analysis until Run recalculates',()=>{
 const {project,analysis}=evaluate();project.components.find(x=>x.reference==='R1').value='2 kΩ';assert.equal(dividerConservation(project,analysis),null);const fresh=dividerConservation(project,runSupportedAnalysis(project));close(fresh.currentA,.00225);close(fresh.upperDropV,4.5);
});
test('unresolved wiring, invalid resistances and unsupported results never produce educational evidence',()=>{
 const {project,analysis}=evaluate();const broken=structuredClone(project);broken.nets.pop();assert.equal(dividerConservation(broken,runSupportedAnalysis(broken)),null);
 for(const value of ['0 Ω','-1 Ω','not a resistance']){const x=evaluate({upperResistanceValue:value});assert.equal(dividerConservation(x.project,x.analysis),null)}
 assert.equal(dividerConservation(project,{...analysis,state:'blocked'}),null);assert.equal(dividerConservation(project,{...analysis,result:{kind:'other'}}),null);
});
test('corrupt result values cannot be presented as native circuit measurements',()=>{
 const {project,analysis}=evaluate();for(const key of ['currentA','sourceVoltage','upperResistance','outputVoltage']){const corrupt=structuredClone(analysis);corrupt.result[key]=Infinity;assert.equal(dividerConservation(project,corrupt),null)}
 const stale=structuredClone(analysis);stale.result.currentA*=2;assert.equal(dividerConservation(project,stale),null);
});
test('four native languages include meaningful units, balances and a component-edit experiment',()=>{
 const {project,analysis}=evaluate();const e=dividerConservation(project,analysis);const instructions=new Set();for(const locale of ['en','de','yo','pcm']){const p=dividerConservationPresentation(e,locale);assert.equal(p.metrics.length,8);assert.ok(p.metrics.some(x=>x[1]==='3 mA'));assert.ok(p.metrics.some(x=>x[1]==='27 mW'));assert.ok(p.metrics.some(x=>x[1]==='27 mW = 9 mW + 18 mW'));assert.ok(p.instruction.length>100);instructions.add(p.instruction)}assert.equal(instructions.size,4);assert.equal(dividerConservationPresentation(null),null);
});
