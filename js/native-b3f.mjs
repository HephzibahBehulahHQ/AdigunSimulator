import ledger from "../library/parts-ledger.json" with { type: "json" };
import land from "../library/assets/footprints/omron.b3f-1000/footprint.json" with { type: "json" };

const pinPoints = {
  "1": { x: 108, y: 54, side: "right" },
  "2": { x: 4, y: 54, side: "left" },
  "3": { x: 108, y: 18, side: "right" },
  "4": { x: 4, y: 18, side: "left" }
};
const pins = Object.freeze(Object.keys(pinPoints));
const symbolSize = Object.freeze({ width: 112, height: 72 });
const pads = land.pads.map(pad => ({ ...pad, widthMm: land.padPattern.diameterMm, drillMm: land.padPattern.drillMm }));
const parts = new Map(ledger.records.filter(row => row.evidenceNote === "library/evidence/omron.b3f-switches.md" && row.footprintAsset && row.symbolAsset)
  .map(row => [row.id, Object.freeze({
    id: row.id, type: row.type, defaultValue: row.manufacturerPartNumber, package: row.package,
    manufacturer: row.manufacturer, prefix: "SW", category: "Inputs", technology: "through-hole",
    pins, pinPoints, symbolSize, fixedContactPairs: [["1", "2"], ["3", "4"]],
    runtimeModel: Object.freeze({
      id: "b3f-settled-dc", status: "supported", scope: "Single DC series-resistor fixture, settled states only",
      minRatedCurrentA: row.ratings.find(rating => rating.name === "Resistive load rated minimum current").value / 1000,
      maxRatedCurrentA: row.ratings.find(rating => rating.name === "Resistive load rated maximum current").value / 1000,
      pressedResistanceOhm: row.ratings.find(rating => rating.name === "Maximum initial contact resistance").value
    }),
    footprint: { ...land, partId: row.id, package: row.package, pads,
      packageOutline: { ...land.packageOutline, drawing: row.packageEvidence.drawing } },
    views: { schematic: true, pcb: true, breadboard: false },
    mappingDiagnostics: {
      breadboard: "Verify a B3F adapter maps the 6.5 × 4.5 mm lead pattern to breadboard holes, then check contact continuity.",
      pcb: "Clear room for the four-hole B3F footprint and add the switch again."
    }
  })]));

export const findNativeB3f = id => parts.get(id) ?? null;

export function renderNativeB3f(part) {
  const terminals = part.pins.map(pin => {
    const { x, y, side } = pinPoints[pin];
    const left = side === "left";
    return `<path class="symbol-stroke" data-symbol-pin="${pin}" d="M${x} ${y}H${left ? 28 : 84}"/><text class="symbol-text" x="${left ? 15 : 97}" y="${y - 5}">${pin}</text>`;
  }).join("");
  return `<svg class="schematic-symbol" viewBox="0 0 112 72" preserveAspectRatio="none" role="img" aria-label="${part.defaultValue} normally open switch">${terminals}<path class="symbol-stroke" d="M28 18H84M28 54H84M56 18V28M56 54V43L66 32"/><circle class="symbol-stroke" cx="56" cy="30" r="2"/></svg>`;
}
