import { findNativeKingbrightDisplay, renderNativeKingbrightDisplay } from "./native-kingbright-display.mjs";
import { findNativeB3f, renderNativeB3f } from "./native-b3f.mjs";
import { findNativeHvd308x, renderNativeHvd308x } from "./native-hvd308x.mjs";
import { findNativeEeprom, renderNativeEeprom } from "./native-eeprom-parts.mjs";
import { findNativeSamtecHeader, renderNativeSamtecHeader } from "./native-samtec-headers.mjs";
import { findNativeStAdjustableRegulator, renderNativeStAdjustableRegulator, findNativeStLowCurrentRegulator, renderNativeStLowCurrentRegulator } from "./native-st-adjustable-regulator.mjs";
import { findNativeStL78, renderNativeStL78 } from "./native-st-l78.mjs";
import { findNativeStTriac, renderNativeStTriac } from "./native-st-triac.mjs";
import { findNativeSmbj, renderNativeSmbj } from "./native-smbj.mjs";
import { findNativeCoilcraftXgl } from "./native-xgl4020.mjs";
import { findNativeMosfet, renderNativeMosfet } from "./native-mosfet-parts.mjs";
import { findNativeBipolar, renderNativeBipolarSchematic } from "./bcp-native-parts.mjs";
import { schematicPinPoint, schematicSymbolSize } from "./schematic-pin-layout.mjs";
import { renderPrimitiveSymbol } from "./schematic-primitive-svg.mjs";
import { SCHEMATIC_PRIMITIVES } from "./schematic-primitives.mjs";
const escape = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" })[c]);
export function renderSchematicSymbol(part, component) {
  if (!part || !Array.isArray(part.pins) || !part.pins.length) return null;
  if (findNativeCoilcraftXgl(part.id)) return renderSchematicSymbol({ ...part, id: "passive.inductor" }, component);
  const display = findNativeKingbrightDisplay(part.id);
  if (display) return renderNativeKingbrightDisplay(display);
  const tactile = findNativeB3f(part.id);
  if (tactile) return renderNativeB3f(tactile);
  const rs485 = findNativeHvd308x(part.id);
  if (rs485) return renderNativeHvd308x(rs485);
  const header = findNativeSamtecHeader(part.id);
  if (header) return renderNativeSamtecHeader(header);
  if (findNativeStLowCurrentRegulator(part.id)) return renderNativeStLowCurrentRegulator(part);
  if (findNativeStAdjustableRegulator(part.id)) return renderNativeStAdjustableRegulator(part);
  if (findNativeStL78(part.id)) return renderNativeStL78();
  if (findNativeStTriac(part.id)) return renderNativeStTriac();
  const smbj = findNativeSmbj(part.id);
  if (smbj) return renderNativeSmbj(smbj);
  const eeprom = findNativeEeprom(part.id);
  if (eeprom) return renderNativeEeprom(eeprom);
  const mosfet = findNativeMosfet(part.id);
  if (mosfet) return renderNativeMosfet(mosfet);
  const bcp = findNativeBipolar(part.id);
  if (bcp) return renderNativeBipolarSchematic(bcp);
  const id=part.id, primitive=renderPrimitiveSymbol(part,component), size=primitive ? SCHEMATIC_PRIMITIVES[id] : schematicSymbolSize(id); let body="";
  if(primitive) body=primitive;
  else if(id==="active.stm32-timer-ideal") {
    const stubs=part.pins.map(pin=>{const p=schematicPinPoint({libraryId:id,position:{schematic:[0,0]}},part.pins,pin);return p ? `<path class="symbol-stroke" data-symbol-pin="${escape(pin)}" d="M${p.x} ${p.y} H${p.side==="left"?12:112}"/>` : "";}).join("");
    body='<rect class="symbol-stroke controller-symbol-body" x="12" y="2" width="100" height="126" rx="3"/>'+stubs+'<text class="symbol-text controller-symbol-title" x="62" y="55">STM32</text><text class="symbol-text" x="62" y="73">Timer PWM</text><text class="symbol-text" x="62" y="88">ideal model</text>';
  } else {
    const left=Math.ceil(part.pins.length/2), right=part.pins.length-left;
    const stubs=part.pins.map(pin=>{const p=schematicPinPoint({position:{schematic:[0,0]}},part.pins,pin);return '<path class="symbol-stroke" d="M'+p.x+' '+p.y+' L'+(p.side==="left"?15:41)+' '+p.y+'"/>';}).join("");
    const h=Math.min(34,Math.max(18,Math.max(left,right)*7)), top=(58-h)/2;
    const label=id==="active.ne556"?"556":escape((part.type??"Part").split(/\s+/).map(word=>word[0]).join("").slice(0,5));
    body='<title>'+escape(part.type)+'</title><path class="symbol-stroke" d="M15 '+top+' H41 V'+(top+h)+' H15 Z"/>'+stubs+'<text class="symbol-text" x="28" y="29">'+label+'</text>';
  }
  return '<svg class="schematic-symbol" preserveAspectRatio="none" viewBox="0 0 '+size.width+' '+size.height+'" role="img" aria-label="'+(primitive?'Schematic symbol for ':'Generic schematic symbol for ')+escape(part.type)+(primitive?'; electrical terminals, not physical package pin numbers':' ; pin placement is editorial')+'">'+body+'</svg>';
}
