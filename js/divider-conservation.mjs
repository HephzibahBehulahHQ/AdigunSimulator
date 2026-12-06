import { analyticalDcScopeRecording } from './analytical-dc-scope.mjs';

// A teaching view of a completed native circuit result, never a separate solver.
export function dividerConservation(project, analysis) {
  if (analysis?.result?.kind !== 'voltage-divider' || !analyticalDcScopeRecording(project, analysis)) return null;
  const r = analysis.result;
  const upperDropV = r.currentA * r.upperResistance;
  const lowerDropV = r.currentA * r.lowerResistance;
  const upperPowerW = r.currentA ** 2 * r.upperResistance;
  const lowerPowerW = r.currentA ** 2 * r.lowerResistance;
  const suppliedPowerW = r.sourceVoltage * r.currentA;
  const voltageResidualV = r.sourceVoltage - upperDropV - lowerDropV;
  const powerResidualW = suppliedPowerW - upperPowerW - lowerPowerW;
  const values = {upperDropV, lowerDropV, upperPowerW, lowerPowerW, suppliedPowerW, voltageResidualV, powerResidualW};
  if (!Object.values(values).every(Number.isFinite)) return null;
  return {...values, currentA:r.currentA, sourceVoltageV:r.sourceVoltage};
}

const words = {
 en:['Circuit current','Upper resistor drop','Lower resistor drop','Source power delivered','Upper resistor dissipation','Lower resistor dissipation','Kirchhoff voltage balance','Power balance','Try it: double both resistance values in Properties, then Run. The voltage division stays the same; current and each resistor’s power halve. Reverse the supply: drops and current reverse, while resistor dissipation stays positive. Ideal unloaded DC resistors; no temperature or transient model.'],
 de:['Strom im Stromkreis','Spannungsabfall am oberen Widerstand','Spannungsabfall am unteren Widerstand','Abgegebene Quellenleistung','Verlustleistung oben','Verlustleistung unten','Kirchhoff-Spannungsbilanz','Leistungsbilanz','Versuch: Beide Widerstandswerte in Eigenschaften verdoppeln und Start drücken. Die Spannungsteilung bleibt gleich; Strom und Widerstandsleistungen halbieren sich. Bei umgekehrter Quelle wechseln Strom und Spannungsabfälle das Vorzeichen, die Verlustleistungen bleiben positiv. Ideale unbelastete Gleichstromwiderstände; kein Temperatur- oder Transientenmodell.'],
 yo:['Ìṣàn nínú circuit','Ìsọ̀kalẹ̀ foliteji resistor òkè','Ìsọ̀kalẹ̀ foliteji resistor ìsàlẹ̀','Agbára tí orísun ń pèsè','Agbára resistor òkè','Agbára resistor ìsàlẹ̀','Ìwọ̀ntúnwọ̀nsì foliteji Kirchhoff','Ìwọ̀ntúnwọ̀nsì agbára','Gbìyànjú: Fi ìlọ́po méjì iye resistor méjèèjì sí Properties, kí o tẹ Run. Ìpín foliteji kò yí; ìṣàn àti agbára resistor kọ̀ọ̀kan dín sí ìdajì. Yí orísun padà: ìṣàn àti ìsọ̀kalẹ̀ foliteji yí àmì padà, ṣùgbọ́n agbára resistor ṣì jẹ́ rere. Resistor DC ideal láìsí ẹrù; kò sí àwòṣe ìwọ̀n-otútù tàbí transient.'],
 pcm:['Circuit current','Upper resistor voltage drop','Lower resistor voltage drop','Power wey source supply','Upper resistor power loss','Lower resistor power loss','Kirchhoff voltage balance','Power balance','Try am: double both resistor values for Properties, then Run. Voltage sharing go stay the same; current and each resistor power go reduce to half. Reverse supply: current and voltage drops go reverse, but resistor power loss go remain positive. Ideal unloaded DC resistors; no temperature or transient model.']
};
export function dividerConservationPresentation(evidence, locale='en') {
 if (!evidence) return null;
 const w=words[locale]??words.en;
 const fmt=(n,unit)=>`${Number((Math.abs(n)<1e-12?0:n).toPrecision(6))} ${unit}`;
 return {metrics:[
  [w[0],fmt(evidence.currentA*1000,'mA')],
  [w[1],fmt(evidence.upperDropV,'V')],[w[2],fmt(evidence.lowerDropV,'V')],
  [w[3],fmt(evidence.suppliedPowerW*1000,'mW')],
  [w[4],fmt(evidence.upperPowerW*1000,'mW')],[w[5],fmt(evidence.lowerPowerW*1000,'mW')],
  [w[6],`${fmt(evidence.sourceVoltageV,'V')} = ${fmt(evidence.upperDropV,'V')} + ${fmt(evidence.lowerDropV,'V')}`],
  [w[7],`${fmt(evidence.suppliedPowerW*1000,'mW')} = ${fmt(evidence.upperPowerW*1000,'mW')} + ${fmt(evidence.lowerPowerW*1000,'mW')}`]
 ],instruction:w[8]};
}
