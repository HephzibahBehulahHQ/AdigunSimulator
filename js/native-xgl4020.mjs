import ledger from "../library/parts-ledger.json" with { type: "json" };
import land from "../library/assets/footprints/coilcraft.xgl4020-102mec/footprint.json" with { type: "json" };

const pins = Object.freeze(["1", "2"]);
const pads = land.pads.map(pad => ({
  ...pad, shape: land.padPattern.shape,
  widthMm: land.padPattern.widthMm, heightMm: land.padPattern.heightMm
}));
const bodyExtent = land.packageOutline.widthMm + land.packageOutline.planarToleranceMm;
export const xgl4020AcModel = Object.freeze({
  id: "coilcraft-xgl4020-102-ac-v1", status: "supported",
  scope: "Small-signal AC only, 100 kHz–80 MHz",
  sourceUrl: "https://www.coilcraft.com/getmedia/61baa897-f477-45c9-af0b-1ac31af89e52/spice_xgl4020.pdf",
  minimumHz: 100_000, maximumHz: 80_000_000
});
export const hasXgl4020AcModel = id => id === "coilcraft.xgl4020-102mec";
const parts = new Map(ledger.records
  .filter(record => record.evidenceNote === "library/evidence/coilcraft.xgl4020.md" &&
    record.footprintAsset && record.symbolAsset)
  .map(record => [record.id, Object.freeze({
    id: record.id, type: record.type, defaultValue: record.manufacturerPartNumber,
    manufacturer: record.manufacturer, prefix: "L", category: "Passive", pins,
    pinNames: record.symbolPinMap, package: record.package, technology: "smd",
    designStatus: record.footprintAsset.designStatus,
    ...(hasXgl4020AcModel(record.id) ? { runtimeModel: xgl4020AcModel } : {}),
    footprint: { ...land, partId: record.id, pads },
    pcbBodySize: { widthMm: bodyExtent, heightMm: bodyExtent },
    views: { breadboard: false, schematic: true, pcb: true },
    mappingDiagnostics: {
      breadboard: "Use an XGL4020 breakout and verify winding-start pad 1 and pad 2 continuity to the seated breadboard headers.",
      pcb: "Clear space for the XGL4020 footprint and add the part again."
    }
  })]));

export const findNativeXgl4020 = id => parts.get(id) ?? null;
