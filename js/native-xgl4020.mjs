import ledger from "../library/parts-ledger.json" with { type: "json" };
import xgl4020Land from "../library/assets/footprints/coilcraft.xgl4020-102mec/footprint.json" with { type: "json" };

import xgl4030Land from "../library/assets/footprints/coilcraft.xgl4030-102mec/footprint.json" with { type: "json" };
import xgl5030TallLand from "../library/assets/footprints/coilcraft.xgl5030-181mec/footprint.json" with { type: "json" };
import xgl5030Land from "../library/assets/footprints/coilcraft.xgl5030-901mec/footprint.json" with { type: "json" };
import xgl5050Land from "../library/assets/footprints/coilcraft.xgl5050-103mec/footprint.json" with { type: "json" };
import xgl6030Land from "../library/assets/footprints/coilcraft.xgl6030-650mec/footprint.json" with { type: "json" };
import xgl6060Land from "../library/assets/footprints/coilcraft.xgl6060-221mec/footprint.json" with { type: "json" };

const pins = Object.freeze(["1", "2"]);
const lands = new Map([
  ["XGL4020 surface mount", xgl4020Land],
  ["XGL4030 surface mount", xgl4030Land],
  ["XGL5030 surface mount", xgl5030Land],
  ["XGL5050 surface mount", xgl5050Land],
  ["XGL6030 surface mount", xgl6030Land],
  ["XGL6060 surface mount", xgl6060Land]
]);
const xgl5030TallWindings = new Set(["550", "181", "351", "401", "521", "601", "651", "821"]);
// Document 267-2. The 420 winding does not establish a model for the 400 winding.
// Winding code, upper MHz, R1 (Ω), R2 (Ω), C (pF), k1, k2, k3, k4, k5.
const xgl4020Rows = [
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
];
// The 271 row remains pending comparison with vendor port impedance.
const xgl4030Rows = [
  ["450", 1000, 11, 0.00067, 1.53, 1e-6, 0.0078, 0.045, 1e-6, 1e-6],
  ["131", 400, 11, 0.0015, 3.07, 1e-6, 0.0223, 0.13, 1e-6, 1e-6],
  ["301", 200, 5, 0.0025, 6.2, 4.6e-5, 0.0451, 0.30, 1e-3, 1e-3],
  ["401", 200, 3, 0.0028, 5.1, 1e-6, 0.0625, 0.40, 4e-3, 3e-5],
  ["471", 200, 4.5, 0.0034, 6.5, 1e-6, 0.069, 0.47, 2.5e-3, 3e-5],
  ["621", 200, 3, 0.0041, 7.06, 1e-6, 0.097, 0.62, 1e-6, 1e-6],
  ["761", 200, 4.5, 0.0049, 7.1, 4e-5, 0.130, 0.76, 1e-6, 1e-6],
  ["102", 200, 8.5, 0.0065, 6.6, 1e-6, 0.175, 1, 1e-6, 1e-6],
  ["122", 200, 6, 0.0085, 6.6, 1e-6, 0.210, 1.2, 1e-6, 1e-6],
  ["152", 150, 7, 0.0095, 6.4, 1e-6, 0.265, 1.5, 2e-3, 0.1],
  ["222", 150, 7.5, 0.0135, 6.85, 1e-6, 0.370, 2.2, 1e-6, 1e-6],
  ["332", 150, 8, 0.0199, 7.25, 1e-6, 0.550, 3.3, 1e-6, 1e-6],
  ["472", 100, 8, 0.0285, 7.5, 1e-6, 0.930, 4.7, 1e-6, 1e-6],
  ["562", 100, 9, 0.0315, 7.6, 1e-6, 1, 5.6, 3e-2, 0.1],
  ["682", 75, 13.5, 0.0435, 8.2, 1e-6, 1.22, 6.8, 1e-6, 1e-6],
  ["822", 75, 11, 0.0506, 7.12, 1e-6, 1.70, 8.2, 3.5e-2, 1e-4],
  ["103", 50, 10.5, 0.063, 8.2, 1e-6, 2.20, 10, 6.5e-2, 1e-6],
  ["123", 50, 19.5, 0.0785, 7.89, 1e-6, 2.69, 12, 9.5e-2, 1e-6]
];
const xgl5030Rows = [
  ["181", 300, 5.6, 0.0016, 6.3, 0.000001, 0.028, 0.18, 0.000001, 0.000001],
  ["351", 250, 5.2, 0.0022, 7.7, 0.000001, 0.056, 0.35, 0.000001, 0.000001],
  ["401", 250, 4.5, 0.0027, 8.1, 0.000001, 0.061, 0.4, 0.000001, 0.000001],
  ["521", 250, 6.2, 0.003, 8.3, 0.000001, 0.083, 0.52, 0.000001, 0.000001],
  ["601", 250, 5.3, 0.0032, 9.6, 0.000001, 0.097, 0.6, 0.000001, 0.000001],
  ["651", 200, 4.1, 0.004, 8, 0.000001, 0.096, 0.65, 0.000001, 0.000001],
  ["821", 200, 4.1, 0.0046, 9.1, 0.00005, 0.129, 0.82, 0.000001, 0.000001],
  ["901", 200, 4.8, 0.0052, 7.8, 0.00005, 0.14, 0.9, 0.000001, 0.000001],
  ["102", 200, 4.2, 0.0058, 8.6, 0.000025, 0.174, 1, 0.000001, 0.000001],
  ["122", 200, 5.2, 0.006, 8.8, 0.0001, 0.183, 1.2, 0.000001, 0.000001],
  ["152", 200, 5.2, 0.0079, 8.5, 0.000001, 0.262, 1.5, 0.000001, 0.000001],
  ["182", 200, 5.8, 0.0087, 9.7, 0.000001, 0.284, 1.8, 0.000001, 0.000001],
  ["222", 100, 6.2, 0.0106, 9.2, 0.000001, 0.357, 2.2, 0.000001, 0.000001],
  ["332", 100, 4.8, 0.0149, 9.4, 0.0002, 0.609, 3.3, 0.000001, 0.000001],
  ["472", 100, 5, 0.0245, 9.9, 0.00001, 0.84, 4.7, 0.000001, 0.000001],
  ["562", 100, 5, 0.027, 8.9, 0.00001, 0.993, 5.6, 0.000001, 0.000001],
  ["682", 100, 6.4, 0.0321, 10, 0.00001, 1.26, 6.8, 0.000001, 0.000001],
  ["822", 100, 6, 0.041, 10.1, 0.00004, 1.53, 8.2, 0.000001, 0.000001],
  ["103", 100, 5.7, 0.0484, 10.8, 0.00004, 1.77, 10, 0.000001, 0.000001],
  ["123", 100, 6.2, 0.0565, 10.2, 0.00004, 2.32, 12, 0.000001, 0.000001],
  ["153", 100, 5.5, 0.0771, 10.4, 0.00004, 3.15, 15, 0.000001, 0.000001],
  ["183", 100, 5.8, 0.0977, 10.1, 0.00004, 3.15, 18, 0.000001, 0.000001],
  ["223", 100, 7.5, 0.119, 10.9, 0.0003, 3.34, 22, 0.000001, 0.000001]
];
const xgl5050Rows = [
  ["161", 350, 7, 0.0015, 5.4, 0.000001, 0.023, 0.16, 0.000001, 0.000001],
  ["331", 200, 5, 0.002, 7.8, 0.000001, 0.055, 0.33, 0.000001, 0.000001],
  ["501", 200, 4.6, 0.0027, 7, 0.000001, 0.08, 0.5, 0.000001, 0.000001],
  ["561", 200, 4.8, 0.003, 6.4, 0.000001, 0.088, 0.56, 0.000001, 0.000001],
  ["721", 200, 4.7, 0.0033, 8.2, 0.000001, 0.12, 0.72, 0.000001, 0.000001],
  ["821", 200, 4.2, 0.0035, 5.4, 0.000001, 0.12, 0.82, 0.000001, 0.000001],
  ["102", 150, 1.2, 0.0039, 5.6, 0.000001, 0.14, 1, 0.000001, 0.000001],
  ["122", 150, 4.3, 0.0046, 8.2, 0.000001, 0.19, 1.2, 0.000001, 0.000001],
  ["152", 150, 5.2, 0.0057, 8.8, 0.000001, 0.26, 1.5, 0.000001, 0.000001],
  ["182", 150, 5.2, 0.0078, 8.6, 0.000001, 0.32, 1.8, 0.000001, 0.000001],
  ["222", 150, 5.2, 0.0082, 8.8, 0.000001, 0.42, 2.2, 0.000001, 0.000001],
  ["282", 150, 6.2, 0.0098, 7.6, 0.000001, 0.5, 2.8, 0.000001, 0.000001],
  ["332", 150, 5.8, 0.0115, 8.6, 0.000001, 0.64, 3.3, 0.000001, 0.000001],
  ["472", 150, 6.2, 0.016, 8.4, 0.000001, 0.94, 4.7, 0.000001, 0.000001],
  ["562", 100, 6, 0.0197, 8.4, 0.000001, 1.2, 5.6, 0.000001, 0.000001],
  ["682", 100, 6.4, 0.0231, 7.6, 0.000001, 1.4, 6.8, 0.000001, 0.000001],
  ["822", 100, 6.8, 0.0275, 9.6, 0.000001, 1.9, 8.2, 0.000001, 0.000001],
  ["103", 100, 7.4, 0.0336, 8.7, 0.000001, 2.3, 10, 0.000001, 0.000001],
  ["123", 75, 7.4, 0.043, 9, 0.000001, 2.8, 12, 0.000001, 0.000001],
  ["153", 75, 8.4, 0.0549, 9, 0.000001, 3.6, 15, 0.000001, 0.000001],
  ["183", 50, 11, 0.0625, 9.2, 0.000001, 3.6, 18, 0.000001, 0.000001],
  ["223", 50, 10, 0.0795, 9.2, 0.000001, 4.4, 22, 0.000001, 0.000001],
  ["333", 50, 13, 0.118, 10, 0.000001, 8.1, 33, 0.000001, 0.000001]
];
const acModels = new Map([
  ["xgl4020", "https://www.coilcraft.com/getmedia/61baa897-f477-45c9-af0b-1ac31af89e52/spice_xgl4020.pdf", xgl4020Rows],
  ["xgl4030", "https://www.coilcraft.com/getmedia/f781ec7c-521b-48c6-b53f-5d64dfcde69c/spice_xgl4030.pdf", xgl4030Rows],
  ["xgl5030", "https://www.coilcraft.com/getmedia/a8f7134c-ae90-44f8-80c0-0891af481369/spice_xgl5030.pdf", xgl5030Rows],
  ["xgl5050", "https://www.coilcraft.com/getmedia/8e68015b-77fe-4d86-9d2a-6447d94fbfb5/spice_xgl5050.pdf", xgl5050Rows]
].flatMap(([family, sourceUrl, rows]) => rows.map(([code, upperMhz, r1, r2, capacitancePf, k1, k2, k3, k4, k5]) => [
  `coilcraft.${family}-${code}mec`, Object.freeze({
    metadata: Object.freeze({
      id: `coilcraft-${family}-${code}-ac-v1`, status: "supported",
      scope: `Small-signal AC only, 100 kHz–${upperMhz} MHz`,
      sourceUrl, minimumHz: 100_000, maximumHz: upperMhz * 1e6
    }),
    r1, r2, capacitanceF: capacitancePf * 1e-12, k1, k2, k3, k4, k5
  })
])));
export const getCoilcraftXglAcModel = id => acModels.get(id);
const parts = new Map(ledger.records
  .filter(record => record.manufacturer === "Coilcraft" && lands.has(record.package) &&
    record.footprintAsset && record.symbolAsset)
  .map(record => {
    const winding = record.manufacturerPartNumber.split("-")[1]?.slice(0, 3);
    const land = record.package === "XGL5030 surface mount" && xgl5030TallWindings.has(winding)
      ? xgl5030TallLand : lands.get(record.package);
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
