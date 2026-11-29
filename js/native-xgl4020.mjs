import ledger from "../library/parts-ledger.json" with { type: "json" };
import xgl4020Land from "../library/assets/footprints/coilcraft.xgl4020-102mec/footprint.json" with { type: "json" };

import xgl4030Land from "../library/assets/footprints/coilcraft.xgl4030-102mec/footprint.json" with { type: "json" };

const pins = Object.freeze(["1", "2"]);
const lands = new Map([
  ["library/evidence/coilcraft.xgl4020.md", xgl4020Land],
  ["library/evidence/coilcraft.xgl4030.md", xgl4030Land]
]);
const sourceUrl = "https://www.coilcraft.com/getmedia/61baa897-f477-45c9-af0b-1ac31af89e52/spice_xgl4020.pdf";
// Document 267-2. The 420 winding does not establish a model for the 400 winding.
// Winding code, upper MHz, R1 (Ω), R2 (Ω), C (pF), k1, k2, k3, k4, k5.
const acModels = new Map([
  ["111", 500, 2.1, 0.0014, 4.2, 1e-6, 0.016, 0.11, 1e-6, 7.79e-4],
  ["251", 300, 2, 0.0025, 6, 1e-6, 0.035, 0.25, 2.92e-4, 8.95e-4],
  ["331", 120, 24, 0.003, 6.5, 1e-6, 0.071, 0.33, 6.9e-4, 1e-6],
  ["471", 120, 20, 0.0042, 6.2, 1e-6, 0.089, 0.47, 1.2e-3, 6.3e-2],
  ["601", 100, 47, 0.0051, 6, 1e-6, 0.132, 0.60, 2.4e-3, 6e-4],
  ["821", 90, 17, 0.0077, 6.3, 1e-6, 0.177, 0.82, 1e-6, 1e-6],
  ["102", 80, 34, 0.0082, 6.87, 1e-6, 0.236, 1, 9e-3, 4e-3],
  ["152", 60, 30, 0.013, 7.82, 1e-6, 0.440, 1.50, 1e-6, 1e-6],
  ["222", 50, 63, 0.0195, 7.12, 1e-6, 0.660, 2.20, 1e-6, 1e-6],
  ["332", 50, 36, 0.0308, 7.92, 1e-6, 0.980, 3.30, 6.9e-3, 1e-2],
  ["472", 35, 39, 0.043, 8.62, 1e-6, 1.440, 4.70, 1e-2, 1e-4],
  ["562", 35, 22, 0.0487, 9, 1e-6, 1.780, 5.60, 1e-6, 1.3e-3],
  ["682", 25, 52, 0.0636, 7.8, 1e-6, 1.930, 6.80, 1e-2, 1e-6],
  ["822", 25, 50, 0.071, 7.2, 1e-6, 3.400, 8.20, 1.3e-4, 1e-6]
].map(([code, upperMhz, r1, r2, capacitancePf, k1, k2, k3, k4, k5]) => [
  `coilcraft.xgl4020-${code}mec`, Object.freeze({
    metadata: Object.freeze({
      id: `coilcraft-xgl4020-${code}-ac-v1`, status: "supported",
      scope: `Small-signal AC only, 100 kHz–${upperMhz} MHz`,
      sourceUrl, minimumHz: 100_000, maximumHz: upperMhz * 1e6
    }),
    r1, r2, capacitanceF: capacitancePf * 1e-12, k1, k2, k3, k4, k5
  })
]));
export const getXgl4020AcModel = id => acModels.get(id);
const parts = new Map(ledger.records
  .filter(record => lands.has(record.evidenceNote) &&
    record.footprintAsset && record.symbolAsset)
  .map(record => {
    const land = lands.get(record.evidenceNote);
    const { shape, widthMm, heightMm } = land.padPattern;
    const pads = land.pads.map(pad => ({ ...pad, shape, widthMm, heightMm }));
    const { widthMm: bodyWidth, lengthMm: bodyLength, planarToleranceMm } = land.packageOutline;
    return [record.id, Object.freeze({
      id: record.id, type: record.type, defaultValue: record.manufacturerPartNumber,
      manufacturer: record.manufacturer, prefix: "L", category: "Passive", pins,
      pinNames: record.symbolPinMap, package: record.package, technology: "smd",
      designStatus: record.footprintAsset.designStatus,
      ...(acModels.has(record.id) ? { runtimeModel: acModels.get(record.id).metadata } : {}),
      footprint: { ...land, partId: record.id, pads },
      pcbBodySize: { widthMm: bodyWidth + planarToleranceMm, heightMm: bodyLength + planarToleranceMm },
      views: { breadboard: false, schematic: true, pcb: true },
      mappingDiagnostics: {
        breadboard: `Use a ${land.package} breakout and verify winding-start pad 1 and pad 2 continuity to the seated breadboard headers.`,
        pcb: `Clear space for the ${land.package} footprint and add the part again.`
      }
    })];
  }));

export const findNativeCoilcraftXgl = id => parts.get(id) ?? null;
