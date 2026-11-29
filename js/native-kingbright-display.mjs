import ledger from "../library/parts-ledger.json" with { type: "json" };
import land from "../library/assets/footprints/kingbright.sa56-11ewa/footprint.json" with { type: "json" };

const segments = ["7", "6", "4", "2", "1", "9", "10", "5"];
const pins = Object.freeze(["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"]);
const symbolSize = Object.freeze({ width: 144, height: 166 });
const pcbBodySize = Object.freeze({ widthMm: 12.7, heightMm: 19.05 });
const pinPoints = Object.freeze({
  ...Object.fromEntries(segments.map((pin, index) => [pin, { x: 4, y: 18 + index * 18, side: "left" }])),
  "3": { x: 140, y: 36, side: "right" },
  "8": { x: 140, y: 126, side: "right" }
});
const pads = land.pads.map(pad => ({ ...pad, widthMm: land.padPattern.diameterMm, drillMm: land.padPattern.drillMm }));
const parts = new Map(ledger.records.filter(row => row.evidenceNote === "library/evidence/kingbright.sa-sc56-11.md" && row.symbolAsset && row.footprintAsset)
  .map(row => [row.id, Object.freeze({
    id: row.id, type: row.type, defaultValue: row.manufacturerPartNumber, package: row.package,
    manufacturer: row.manufacturer, prefix: "DISP", category: "Instruments", technology: "through-hole",
    pins, pinPoints, symbolSize, pcbBodySize, commonAnode: row.symbolPinMap["3"] === "Common anode",
    pinLabels: row.symbolPinLabels, fixedContactPairs: [["3", "8"]], fixedContactRule: "DISPLAY_COMMON_NET",
    runtimeModel: Object.freeze({
      id: "kingbright-segment-dc", status: "supported", scope: "5 V single-segment DC fixture at nominal 10 mA and 25 °C",
      forwardVoltageV: row.ratings.find(rating => rating.name === "Typical forward voltage at 10 mA and 25 °C").value,
      testCurrentA: 0.01
    }),
    footprint: {
      ...land, partId: row.id, pads,
      padPattern: { ...land.padPattern, drillSourceUrl: row.datasheet.url },
      packageOutline: { sourceUrl: row.datasheet.url, drawing: row.packageEvidence.drawing }
    },
    views: { schematic: true, pcb: true, breadboard: false },
    mappingDiagnostics: {
      breadboard: "Verify an adapter or breadboard mapping for the 15.24 mm row spacing and check continuity for all ten pins.",
      pcb: "Clear room for the ten-hole display footprint or use a larger board."
    }
  })]));

export const findNativeKingbrightDisplay = id => parts.get(id) ?? null;

export function renderNativeKingbrightDisplay(part) {
  const branches = segments.map(pin => {
    const { y } = pinPoints[pin];
    const left = part.commonAnode ? 58 : 60;
    const right = part.commonAnode ? 76 : 78;
    const junction = part.commonAnode ? left : right;
    const base = part.commonAnode ? right : left;
    return `<path class="symbol-stroke" data-symbol-pin="${pin}" d="M4 ${y}H${left}"/><path class="symbol-stroke" d="M${right} ${y}H110M${base} ${y-5}L${junction} ${y}L${base} ${y+5}ZM${junction} ${y-6}V${y+6}"/><circle class="symbol-stroke" cx="110" cy="${y}" r="1.5"/><text class="symbol-text" x="30" y="${y-4}">${pin} ${part.pinLabels[pin]}</text>`;
  }).join("");
  const commons = ["3", "8"].map(pin => {
    const { y } = pinPoints[pin];
    return `<path class="symbol-stroke" data-symbol-pin="${pin}" d="M110 ${y}H140"/><text class="symbol-text" x="125" y="${y-4}">${pin} ${part.pinLabels[pin]}</text>`;
  }).join("");
  return `<svg class="schematic-symbol" viewBox="0 0 144 166" preserveAspectRatio="none" role="img" aria-label="${part.defaultValue} ${part.commonAnode ? "common anode" : "common cathode"}"><path class="symbol-stroke" d="M110 18V144"/>${branches}${commons}</svg>`;
}
