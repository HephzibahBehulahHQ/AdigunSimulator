import ledger from "../library/parts-ledger.json" with { type: "json" };
import soic from "../library/assets/footprints/ti.sn65hvd3082edr/footprint.json" with { type: "json" };
import vssop from "../library/assets/footprints/ti.sn65hvd3082edgkr/footprint.json" with { type: "json" };
import pdip from "../library/assets/footprints/ti.sn65hvd3082ep/footprint.json" with { type: "json" };

const patterns = new Map([soic, vssop, pdip].map(asset => [asset.package, asset]));
const parts = new Map(ledger.records.filter(record => record.evidenceNote === "library/evidence/ti.hvd308x-rs485.md" && record.symbolAsset)
  .map(record => {
    const pattern = record.footprintAsset ? patterns.get(record.package) : null;
    const throughHole = pattern === pdip;
    const pins = Object.keys(record.symbolPinMap);
    const footprint = pattern && {
      ...pattern, partId: record.id,
      pads: pattern.pads.map(pad => ({
        ...pad, number: String(pad.number),
        ...(throughHole ? { widthMm: pattern.padPattern.diameterMm, drillMm: pattern.padPattern.drillMm } : {})
      }))
    };
    return [record.id, Object.freeze({
      id: record.id, type: record.type, defaultValue: record.manufacturerPartNumber,
      manufacturer: record.manufacturer, prefix: "U", category: "Active", pins,
      pinNames: record.symbolPinMap, noConnectPins: pins.filter(pin => record.pinElectricalTypes[pin] === "no-connect"),
      noConnectRule: "RS485_NC_CONNECTED",
      symbolSize: { width: 144, height: (pins.length / 2 + 1) * 18 },
      technology: throughHole ? "through-hole" : "smd", package: record.package, footprint,
      designStatus: record.footprintAsset?.designStatus,
      views: { schematic: true, breadboard: false, pcb: Boolean(footprint) },
      mappingDiagnostics: {
        breadboard: throughHole ? "Check the formed PDIP lead span against the BB400 center-gap rows and verify continuity from each numbered leg to its intended strip before assigning holes."
          : "Use a breakout for this exact package and verify every pad-to-header connection before assigning breadboard holes.",
        pcb: footprint ? "Clear space on the PCB for the package footprint and add the part again."
          : "Obtain the TI NS 14-pin land pattern and verify its pad geometry and pin 1 orientation."
      }
    })];
  }));

export const findNativeHvd308x = id => parts.get(id) ?? null;

export function hvd308xPinPoint(part, pin) {
  const index = Number(pin) - 1;
  const left = index < part.pins.length / 2;
  return { x: left ? 4 : 140, y: (1 + (left ? index : part.pins.length - 1 - index)) * 18, side: left ? "left" : "right" };
}

export function renderNativeHvd308x(part) {
  const { width, height } = part.symbolSize;
  const terminals = part.pins.map(pin => {
    const { x, y, side } = hvd308xPinPoint(part, pin);
    const left = side === "left";
    const label = left ? pin + " " + part.pinNames[pin] : part.pinNames[pin] + " " + pin;
    return `<path class="symbol-stroke" data-symbol-pin="${pin}" d="M${x} ${y}H${left ? 27 : 117}"/><text class="symbol-text" x="${left ? 33 : 111}" y="${y + 3}" style="text-anchor:${left ? "start" : "end"}">${label}</text>`;
  }).join("");
  return `<svg class="schematic-symbol" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="${part.defaultValue} schematic"><rect class="symbol-stroke" x="27" y="6" width="90" height="${height - 12}" rx="3"/>${terminals}</svg>`;
}
