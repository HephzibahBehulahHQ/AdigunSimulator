import {calculateLandingDivider,DEFAULT_LANDING_DIVIDER} from './landing-divider.mjs';
const copy={
 en:['Build a circuit.','Understand the result.','Design connected circuits, compare linked Breadboard, Schematic and PCB views, and test the supported electrical models.','Open Studio →','Try a voltage divider','Supply (V)','Upper resistor (kΩ)','Lower resistor (kΩ)','Circuit current','Output voltage','Source / resistor power','Ideal unloaded DC model. Change one value and compare voltage, current and power.','Download experiment JSON','Reset experiment','Open the default circuit →','Enter 0–24 V and 0.1–100 kΩ for each resistor.','Language'],
 de:['Schaltung bauen.','Ergebnisse verstehen.','Schaltungen verbinden, Breadboard, Schaltplan und Leiterplatte vergleichen und die unterstützten elektrischen Modelle untersuchen.','Studio öffnen →','Einen Spannungsteiler ausprobieren','Quelle (V)','Oberer Widerstand (kΩ)','Unterer Widerstand (kΩ)','Strom im Stromkreis','Ausgangsspannung','Quellen- / Widerstandsleistung','Ideales unbelastetes Gleichstrommodell. Einen Wert ändern und Spannung, Strom und Leistung vergleichen.','Versuchs-JSON herunterladen','Versuch zurücksetzen','Standardschaltung öffnen →','0–24 V und jeweils 0,1–100 kΩ eingeben.','Sprache'],
 yo:['Kọ circuit kan.','Lóye àbájáde.','So circuit pọ̀, fi Breadboard, Schematic àti PCB tí ó jọ ṣiṣẹ́ wé ara wọn, kí o sì dán àwọn àwòṣe iná mọ̀nàmọ́ná wò.','Ṣí Studio →','Dán voltage divider wò','Orísun (V)','Resistor òkè (kΩ)','Resistor ìsàlẹ̀ (kΩ)','Ìṣàn circuit','Foliteji ìjáde','Agbára orísun / resistor','Àwòṣe DC ideal láìsí ẹrù. Yí iye kan padà kí o sì fi foliteji, ìṣàn àti agbára wé ara wọn.','Gba JSON ìdánwò','Tún ìdánwò bẹ̀rẹ̀','Ṣí circuit àkọ́kọ́ →','Tẹ 0–24 V àti 0.1–100 kΩ fún resistor kọ̀ọ̀kan.','Èdè'],
 pcm:['Build one circuit.','Understand the result.','Connect circuits, compare linked Breadboard, Schematic and PCB views, then test the electrical models wey app support.','Open Studio →','Try voltage divider','Supply (V)','Upper resistor (kΩ)','Lower resistor (kΩ)','Circuit current','Output voltage','Source / resistor power','Ideal unloaded DC model. Change one value, then compare voltage, current and power.','Download experiment JSON','Reset experiment','Open default circuit →','Enter 0–24 V and 0.1–100 kΩ for each resistor.','Language']
};
export function mountLandingDivider(root){
 const fields=['supplyV','upperKOhm','lowerKOhm'].map(key=>root.querySelector(`[data-divider-input="${key}"]`));
 const nativeLocale=document.querySelector('#language'),landingLocale=document.querySelector('#landing-language');
 const number=(x,unit)=>`${Number(x.toPrecision(5))} ${unit}`;
 let current;
 function paint(){
  const locale=copy[nativeLocale.value]?nativeLocale.value:'en',c=copy[locale];landingLocale.value=locale;document.querySelector('#studio-overview').lang=locale;
  document.querySelectorAll('[data-divider-copy]').forEach(node=>node.textContent=c[Number(node.dataset.dividerCopy)]);
  landingLocale.setAttribute('aria-label',c[16]);fields.forEach((field,index)=>field.setAttribute('aria-label',c[5+index]));
  const inputs=Object.fromEntries(fields.map((f,i)=>[['supplyV','upperKOhm','lowerKOhm'][i],f.value]));current=calculateLandingDivider(inputs);
  const status=root.querySelector('[data-divider-status]');status.textContent=current?'':c[15];
  root.querySelector('[data-divider-download]').disabled=!current;
  for(const node of root.querySelectorAll('[data-divider-output]')){const key=node.dataset.dividerOutput;node.textContent=!current?'—':key==='voltage'?number(current.result.outputVoltage,'V'):key==='current'?number(current.result.currentA*1000,'mA'):number(current.evidence.suppliedPowerW*1000,'mW')+' = '+number(current.evidence.upperPowerW*1000,'mW')+' + '+number(current.evidence.lowerPowerW*1000,'mW');}
  root.querySelector('[data-divider-diagram-source]').textContent=current?number(current.input.supplyV,'V'):'—';
  root.querySelector('[data-divider-diagram-out]').textContent=current?number(current.result.outputVoltage,'V'):'—';
  root.querySelector('svg').classList.toggle('has-dc-current',Boolean(current?.result.currentA));
 }
 fields.forEach(f=>f.addEventListener('input',paint));nativeLocale.addEventListener('change',paint);
 landingLocale.addEventListener('change',()=>{nativeLocale.value=landingLocale.value;nativeLocale.dispatchEvent(new Event('change',{bubbles:true}));paint()});
 root.querySelector('[data-divider-reset]').addEventListener('click',()=>{fields.forEach((f,i)=>f.value=Object.values(DEFAULT_LANDING_DIVIDER)[i]);paint()});
 root.querySelector('[data-divider-download]').addEventListener('click',()=>{if(!current)return;const data={schemaVersion:1,kind:'voltage-divider-experiment',...current,model:'Ideal unloaded DC; no tolerance, heating or transient calculation'};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='voltage-divider-experiment.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)});
 document.querySelector('#landing-theme-toggle').addEventListener('click',()=>document.querySelector('#theme-toggle').click());
 paint();return {paint};
}
