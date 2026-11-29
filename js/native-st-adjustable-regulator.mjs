import ledger from "../library/parts-ledger.json" with { type: "json" };
import lm217 from "../library/assets/footprints/st.lm217d2t-tr/footprint.json" with { type: "json" };
import lm317 from "../library/assets/footprints/st.lm317d2t-tr/footprint.json" with { type: "json" };
import lm317s from "../library/assets/footprints/st.lm317s-tr/footprint.json" with { type: "json" };
import lm317bs from "../library/assets/footprints/st.lm317bs-tr/footprint.json" with { type: "json" };
import lm217l from "../library/assets/footprints/st.lm217ld13tr/footprint.json" with { type: "json" };
import lm317l from "../library/assets/footprints/st.lm317ld13tr/footprint.json" with { type: "json" };

const pins = Object.freeze(["1", "2", "3"]);
const symbolSize = Object.freeze({ width: 180, height: 132 });
const pinPoints = Object.freeze({
  "1": { x: 87, y: 120, side: "bottom" },
  "2": { x: 168, y: 48, side: "right" },
  "3": { x: 12, y: 48, side: "left" }
});
const sotPins = Object.freeze([...pins, "4"]);
const sotPinPoints = Object.freeze({ ...pinPoints, "4": { x: 108, y: 12, side: "top" } });
const outputTie = Object.freeze([Object.freeze(["2", "4"])]);
const footprints = new Map([lm217, lm317, lm317s, lm317bs].map(land => [land.partId, land]));
const parts = new Map(ledger.records.filter(record => record.manufacturer === "STMicroelectronics"
  && record.datasheet?.url === "https://www.st.com/resource/en/datasheet/lm317.pdf" && record.symbolAsset)
  .map(record => [record.id, Object.freeze({
    id: record.id, type: record.type, defaultValue: record.manufacturerPartNumber,
    manufacturer: record.manufacturer, prefix: "U", category: record.category,
    pins: record.package === "SOT-223" ? sotPins : pins,
    pinPoints: record.package === "SOT-223" ? sotPinPoints : pinPoints,
    fixedContactPairs: record.package === "SOT-223" ? outputTie : undefined,
    fixedContactRule: "REGULATOR_OUTPUT_TAB_NET",
    symbolSize, technology: footprints.has(record.id) ? "smd" : "through-hole", package: record.package,
    footprint: footprints.get(record.id), designStatus: record.footprintAsset?.designStatus,
    views: Object.freeze({ schematic: true, pcb: footprints.has(record.id), breadboard: false }),
    mappingDiagnostics: Object.freeze({
      breadboard: footprints.has(record.id)
        ? `Use a ${record.package} breakout with verified adjust, output tab and input mapping, and confirm breadboard fit.`
        : `Verify the ${record.package} lead fit and adjust, output and input hole mapping before breadboard placement.`,
      pcb: footprints.has(record.id)
        ? `Clear a position on the PCB for the regulator's ${record.package} footprint and add the part again.`
        : `Qualify drill and copper land dimensions for the exact ${record.package} variant before PCB placement.`
    })
  })]));

export const findNativeStAdjustableRegulator = id => parts.get(id) ?? null;

const so8Pins = Object.freeze(["1", "2", "3", "4", "5", "6", "7", "8"]);
const so8Points = Object.freeze(Object.fromEntries(so8Pins.map(pin => {
  const number = Number(pin);
  const left = number <= 4;
  return [pin, { x: left ? 12 : 188, y: 42 + 22 * (left ? number - 1 : 8 - number), side: left ? "left" : "right" }];
})));
const lowCurrentParts = new Map([lm217l, lm317l].map(footprint => {
  const record = ledger.records.find(row => row.id === footprint.partId);
  return [record.id, Object.freeze({
    id: record.id, type: record.type, defaultValue: record.manufacturerPartNumber,
    manufacturer: record.manufacturer, prefix: "U", category: record.category,
    pins: so8Pins, pinPoints: so8Points, symbolSize: { width: 200, height: 138 },
    pinLabels: record.symbolPinLabels,
    noConnectPins: ["5", "8"], noConnectRule: "REGULATOR_NC_CONNECTED",
    fixedContactPairs: [["2", "3"], ["2", "6"], ["2", "7"], ["3", "6"], ["3", "7"], ["6", "7"]],
    fixedContactRule: "REGULATOR_OUTPUT_NET",
    technology: "smd", package: record.package, footprint,
    designStatus: record.footprintAsset.designStatus,
    views: { schematic: true, pcb: true, breadboard: false },
    mappingDiagnostics: {
      breadboard: "Verify a SO-8 breakout's eight pad-to-header mappings and breadboard fit.",
      pcb: "Clear space for the eight-land SO-8 footprint and add the regulator again."
    }
  })];
}));
const to92PinPoints = Object.freeze({
  "1": { x: 188, y: 64, side: "right" },
  "2": { x: 12, y: 42, side: "left" },
  "3": { x: 188, y: 42, side: "right" }
});
for (const record of ledger.records.filter(row => row.manufacturer === "STMicroelectronics"
  && row.datasheet?.url === "https://www.st.com/resource/en/datasheet/lm317l.pdf"
  && row.package === "TO-92" && row.symbolAsset)) {
  lowCurrentParts.set(record.id, Object.freeze({
    id: record.id, type: record.type, defaultValue: record.manufacturerPartNumber,
    manufacturer: record.manufacturer, prefix: "U", category: record.category,
    pins, pinPoints: to92PinPoints, symbolSize: { width: 200, height: 94 },
    pinLabels: record.symbolPinLabels, technology: "through-hole", package: record.package,
    views: { schematic: true, pcb: false, breadboard: false },
    mappingDiagnostics: {
      breadboard: "Verify the exact TO-92 lead form and map ADJ, IN and OUT to compatible breadboard holes.",
      pcb: "Qualify the exact TO-92 lead form, finished drill and copper land dimensions before PCB placement."
    }
  }));
}

export const findNativeStLowCurrentRegulator = id => lowCurrentParts.get(id) ?? null;

export function renderNativeStLowCurrentRegulator(part) {
  const terminals = part.pins.map(pin => {
    const { x, y, side } = part.pinPoints[pin];
    const left = side === "left";
    return `<path class="symbol-stroke" data-symbol-pin="${pin}" d="M${x} ${y}H${left ? 52 : 148}"/><text class="symbol-text" x="${left ? 60 : 140}" y="${y + 3}" text-anchor="${left ? "start" : "end"}">${part.pinLabels[pin]}</text>`;
  }).join("");
  const { width, height } = part.symbolSize;
  return `<svg class="schematic-symbol" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="Low-current adjustable voltage regulator"><path class="symbol-stroke" d="M52 22H148V${height - 10}H52Z"/>${terminals}</svg>`;
}

export function renderNativeStAdjustableRegulator(part) {
  const tab = part.package === "SOT-223"
    ? '<path class="symbol-stroke" data-symbol-pin="4" d="M108 12V30"/><path class="symbol-stroke" d="M108 30V48H132"/><text class="symbol-text" x="77" y="24">TAB</text>'
    : "";
  return `<svg class="schematic-symbol" viewBox="0 0 180 132" preserveAspectRatio="none" role="img" aria-label="Adjustable voltage regulator"><path class="symbol-stroke" d="M42 30H132V90H42Z"/><path class="symbol-stroke" data-symbol-pin="1" d="M87 90V120"/><path class="symbol-stroke" data-symbol-pin="2" d="M132 48H168"/><path class="symbol-stroke" data-symbol-pin="3" d="M12 48H42"/><text class="symbol-text" x="93" y="108">ADJ</text><text class="symbol-text" x="138" y="42">OUT</text><text class="symbol-text" x="18" y="42">IN</text>${tab}</svg>`;
}
