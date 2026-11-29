import ledger from "../library/parts-ledger.json" with { type: "json" };
import land from "../library/assets/footprints/st.t1635-600g/footprint.json" with { type: "json" };

const pins = Object.freeze(["1", "2", "3"]);
const symbolSize = Object.freeze({ width: 114, height: 108 });
const pinPoints = Object.freeze({
  "1": { x: 65, y: 96, side: "bottom" },
  "2": { x: 65, y: 12, side: "top" },
  "3": { x: 10, y: 76, side: "left" }
});
const parts = new Map(ledger.records.filter(record =>
  record.datasheet?.url === land.packageOutline.sourceUrl && record.package === land.package
  && record.symbolAsset && record.footprintAsset
).map(record => [record.id, Object.freeze({
  id: record.id, type: record.type, defaultValue: record.manufacturerPartNumber,
  manufacturer: record.manufacturer, prefix: "Q", category: record.category,
  pins, pinPoints, symbolSize, technology: "smd", package: record.package,
  designStatus: record.footprintAsset.designStatus,
  footprint: { ...land, partId: record.id },
  views: Object.freeze({ schematic: true, pcb: true, breadboard: false }),
  mappingDiagnostics: Object.freeze({
    breadboard: "Use a D²PAK breakout with a verified A1, A2 tab and gate mapping, and confirm breadboard fit.",
    pcb: "Clear a position on the PCB for the D²PAK footprint and add the part again."
  })
})]));

export const findNativeStTriac = id => parts.get(id) ?? null;

export function renderNativeStTriac() {
  return `<svg class="schematic-symbol" viewBox="0 0 114 108" preserveAspectRatio="none" role="img" aria-label="Triac"><path class="symbol-stroke" data-symbol-pin="1" d="M65 96V66"/><path class="symbol-stroke" data-symbol-pin="2" d="M65 12V40"/><path class="symbol-stroke" data-symbol-pin="3" d="M10 76H38L50 53"/><path class="symbol-stroke" d="M43 40H87M43 66H87M45 40H65L55 66ZM65 66H85L75 40Z"/><text class="symbol-text" x="72" y="91">A1</text><text class="symbol-text" x="72" y="24">A2</text><text class="symbol-text" x="14" y="71">G</text></svg>`;
}
