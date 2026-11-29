import ledger from "../library/parts-ledger.json" with { type: "json" };
import dpak from "../library/assets/footprints/st.l7805cdt-tr/footprint.json" with { type: "json" };
import d2pak from "../library/assets/footprints/st.l7805cd2t-tr/footprint.json" with { type: "json" };

const pins = Object.freeze(["1", "2", "3"]);
const symbolSize = Object.freeze({ width: 180, height: 132 });
const pinPoints = Object.freeze({
  "1": { x: 12, y: 48, side: "left" },
  "2": { x: 87, y: 120, side: "bottom" },
  "3": { x: 168, y: 48, side: "right" }
});
const lands = new Map([dpak, d2pak].map(footprint => [footprint.package, footprint]));
const parts = new Map(ledger.records.filter(row => row.datasheet?.url === dpak.packageOutline.sourceUrl
  && row.symbolAsset).map(row => {
  const land = row.footprintAsset ? lands.get(row.package) : undefined;
  const limits = row.packageEvidence?.mechanicalLimits;
  const span = limits?.outerLeadSpanMm;
  const leadDiagonal = limits && Math.hypot(limits.leadWidthMm[1], limits.leadThicknessMm[1]);
  const drillFit = leadDiagonal
    ? ` Maximum lead diagonal is approximately ${leadDiagonal.toFixed(2)} mm before assembly clearance.`
    : "";
  const leadFit = span ? ` (outer lead span ${span.map(value => value.toFixed(2)).join("–")} mm)` : "";
  return [row.id, Object.freeze({
    id: row.id, type: row.type, defaultValue: row.manufacturerPartNumber,
    manufacturer: row.manufacturer, prefix: "U", category: row.category,
    pins, pinPoints, symbolSize, technology: land ? "smd" : "through-hole", package: row.package,
    footprint: land && { ...land, partId: row.id },
    designStatus: row.footprintAsset?.designStatus,
    views: { schematic: true, pcb: Boolean(land), breadboard: false },
    mappingDiagnostics: {
      breadboard: land
        ? `Verify a ${row.package} breakout's IN, ground tab and OUT mapping and breadboard fit.`
        : `Verify ${row.package} lead fit${leadFit} and map IN, GND and OUT to compatible breadboard holes.`,
      pcb: land
        ? `Clear a position on the PCB for the ${row.package} footprint and add the regulator again.`
        : `Qualify finished drill and copper land dimensions for the exact ${row.package} variant before PCB placement.${drillFit}`
    }
  })];
}));

export const findNativeStL78 = id => parts.get(id) ?? null;

export function renderNativeStL78() {
  return `<svg class="schematic-symbol" viewBox="0 0 180 132" preserveAspectRatio="none" role="img" aria-label="Fixed positive voltage regulator"><path class="symbol-stroke" d="M42 30H132V90H42Z"/><path class="symbol-stroke" data-symbol-pin="1" d="M12 48H42"/><path class="symbol-stroke" data-symbol-pin="2" d="M87 90V120"/><path class="symbol-stroke" data-symbol-pin="3" d="M132 48H168"/><text class="symbol-text" x="18" y="42">IN</text><text class="symbol-text" x="93" y="108">GND</text><text class="symbol-text" x="138" y="42">OUT</text></svg>`;
}
