import ledger from "../library/parts-ledger.json" with { type: "json" };
import land from "../library/assets/footprints/littelfuse.smbj5.0a/footprint.json" with { type: "json" };

const pins = Object.freeze(["1", "2"]);
const symbolSize = Object.freeze({ width: 80, height: 42 });
const parts = new Map(ledger.records.filter(record => record.id.startsWith("littelfuse.smbj") && record.footprintAsset && record.symbolAsset)
  .map(record => {
    const bidirectional = record.symbolPinMap["1"] === "Terminal 1";
    return [record.id, Object.freeze({
      id: record.id, type: record.type, defaultValue: record.manufacturerPartNumber,
      manufacturer: record.manufacturer, prefix: "D", category: "Protection", pins, symbolSize, bidirectional,
      technology: "smd", package: record.package, designStatus: record.footprintAsset.designStatus,
      footprint: { ...land, partId: record.id, orientation: bidirectional ? "Terminals are electrically interchangeable." : land.orientation },
      views: Object.freeze({ schematic: true, pcb: true, breadboard: false }),
      mappingDiagnostics: Object.freeze({
        breadboard: "Use a DO-214AA breakout with verified pad-to-header mapping and confirm breadboard fit.",
        pcb: "Clear a location on the board for the DO-214AA footprint and add the part again."
      })
    })];
  }));

export const findNativeSmbj = id => parts.get(id) ?? null;

export function smbjPinPoint(part, pin) {
  const left = pin === (part.bidirectional ? "1" : "2");
  return { x: left ? 4 : 76, y: 21, side: left ? "left" : "right" };
}

export function renderNativeSmbj(part) {
  const left = part.bidirectional ? "1" : "2";
  const right = part.bidirectional ? "2" : "1";
  const shape = part.bidirectional ? "M25 12L40 21L25 30ZM55 12L40 21L55 30ZM34 12H40V30H46" : "M25 12L54 21L25 30ZM60 12H54V30H48";
  return `<svg class="schematic-symbol" viewBox="0 0 80 42" preserveAspectRatio="none" role="img" aria-label="${part.type}"><path class="symbol-stroke" data-symbol-pin="${left}" d="M4 21H25"/><path class="symbol-stroke" d="${shape}"/><path class="symbol-stroke" data-symbol-pin="${right}" d="M${part.bidirectional ? 55 : 54} 21H76"/><text class="symbol-text" x="8" y="12">${part.bidirectional ? "1" : "A"}</text><text class="symbol-text" x="68" y="12">${part.bidirectional ? "2" : "K"}</text></svg>`;
}
