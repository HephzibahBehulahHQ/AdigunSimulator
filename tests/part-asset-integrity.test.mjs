import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { exportPcbFabrication } from "../js/pcb-export.mjs";
import { renderPcbPreviewSvg } from "../js/pcb-preview.mjs";
import { validatePartAssetIntegrity } from "../scripts/part-asset-integrity.mjs";

const bytes = "<svg><g data-pin=\"1\" data-electrical-type=\"input\"><path/><text data-pin-label-for=\"1\">IN</text><text class=\"pin-number\">1</text></g></svg>\n";
const hash = createHash("sha256").update(bytes).digest("hex");
const ledger = () => ({ records: [{
  id: "example.part",
  symbolAsset: {
    sourceUrl: "https://raw.githubusercontent.com/example/repo/main/library/assets/parts/example.part/symbol.svg",
    sha256: hash
  },
  symbolPinMap: { "1": "IN" },
  symbolPinLabels: { "1": "IN" }
}] });

const mappedAssets = () => {
  const svg = `<svg><g data-pin="1" data-electrical-type="input"><path/><text data-pin-label-for="1">IN</text><text class="pin-number">1</text></g></svg>\n`;
  const footprint = `${JSON.stringify({ partId: "example.part", pads: [{ number: "2", xMm: 0, yMm: 0 }] })}\n`;
  return {
    svg,
    footprint,
    record: {
      id: "example.part",
      symbolAsset: {
        sourceUrl: "https://raw.githubusercontent.com/example/repo/main/library/assets/parts/example.part/symbol.svg",
        sha256: createHash("sha256").update(svg).digest("hex")
      },
      symbolPinMap: { "1": "IN" },
      symbolPinLabels: { "1": "IN" },
      pinElectricalTypes: { "1": "input" },
      footprintAsset: {
        sourceUrl: "https://raw.githubusercontent.com/example/repo/main/library/assets/footprints/example.part/footprint.json",
        sha256: createHash("sha256").update(footprint).digest("hex")
      },
      footprintEvidence: { assetPath: "library/assets/footprints/example.part/footprint.json" },
      footprintPadMap: { "1": "2" }
    }
  };
};

test("part asset integrity verifies the local source path and SHA-256", async () => {
  const result = await validatePartAssetIntegrity(ledger(), async (path) => {
    assert.equal(path, "library/assets/parts/example.part/symbol.svg");
    return bytes;
  });
  assert.deepEqual(result, { valid: true, errors: [] });
});

test("part asset integrity blocks missing assets, unsafe paths, and checksum drift", async () => {
  const unsafe = ledger();
  unsafe.records[0].symbolAsset.sourceUrl = "https://raw.githubusercontent.com/example/repo/main/outside.svg";
  const result = await validatePartAssetIntegrity(unsafe, async () => "<svg>changed</svg>\n");
  assert.ok(result.errors.some((issue) => issue.code === "ASSET_SOURCE_PATH"));
  assert.ok(result.errors.some((issue) => issue.code === "ASSET_HASH"));

  const missing = ledger();
  missing.records[0].id = "../escape";
  const blocked = await validatePartAssetIntegrity(missing, async () => { throw new Error("missing"); });
  assert.ok(blocked.errors.some((issue) => issue.code === "ASSET_PATH"));
});

test("part asset integrity requires pin and visible-label maps for every symbol asset", async () => {
  const missingMaps = ledger();
  delete missingMaps.records[0].symbolPinMap;
  delete missingMaps.records[0].symbolPinLabels;
  const result = await validatePartAssetIntegrity(missingMaps, async () => bytes);
  assert.ok(result.errors.some((issue) => issue.code === "SYMBOL_VISIBLE_LABEL_MAP_REQUIRED"));
});

test("part asset integrity ties generated symbol labels and footprint pads to ledger maps", async () => {
  const fixture = mappedAssets();
  const readAsset = async (path) => path.endsWith("symbol.svg") ? fixture.svg : fixture.footprint;
  const valid = await validatePartAssetIntegrity({ records: [fixture.record] }, readAsset);
  assert.deepEqual(valid, { valid: true, errors: [] });

  const mismatched = structuredClone(fixture.record);
  mismatched.symbolPinMap["1"] = "OUT";
  mismatched.footprintPadMap["1"] = "4";
  const result = await validatePartAssetIntegrity({ records: [mismatched] }, readAsset);
  assert.ok(result.errors.some((issue) => issue.code === "SYMBOL_PIN_MAP_ASSET"));
  assert.ok(result.errors.some((issue) => issue.code === "FOOTPRINT_PAD_MAP_ASSET"));

  const mislabeled = structuredClone(fixture.record);
  const mislabeledSvg = fixture.svg.replace(">IN<", ">OUT<");
  const labelResult = await validatePartAssetIntegrity({ records: [mislabeled] }, async (path) => path.endsWith("symbol.svg") ? mislabeledSvg : fixture.footprint);
  assert.ok(labelResult.errors.some((issue) => issue.code === "SYMBOL_VISIBLE_LABEL_ASSET"));

  const misnumbered = structuredClone(fixture.record);
  misnumbered.symbolPinLabels = { "2": "IN" };
  const numberResult = await validatePartAssetIntegrity({ records: [misnumbered] }, readAsset);
  assert.ok(numberResult.errors.some((issue) => issue.code === "SYMBOL_VISIBLE_LABEL_ASSET"));
});

test("all ledger-mapped visible symbol labels match their source SVG assets", async () => {
  const ledger = JSON.parse(await readFile(new URL("../library/parts-ledger.json", import.meta.url), "utf8"));
  const records = ledger.records.filter((record) => record.symbolPinLabels);
  const result = await validatePartAssetIntegrity({ records }, (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8"));
  assert.equal(records.length, 1787);
  assert.deepEqual(result, { valid: true, errors: [] });
});

test("POExxPR footprints preserve top-view numbering and lands for unused terminals", async () => {
  const load = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
  const { records } = await load("../library/parts-ledger.json");
  const transformers = records.filter((record) => record.evidenceNote === "library/evidence/coilcraft.poexxpr.md");
  assert.equal(transformers.length, 12);
  for (const record of transformers) {
    const footprint = await load(`../${record.footprintEvidence.assetPath}`);
    assert.deepEqual(footprint.padPattern, {
      shape: "rectangle", widthMm: 1.55, heightMm: 1.27, rowCenterSpacingMm: 16.54, pitchMm: 2.5
    });
    assert.deepEqual(footprint.pads.map(({ xMm, yMm }) => [xMm, yMm]), [
      [-8.27, 5], [-8.27, 2.5], [-8.27, 0], [-8.27, -2.5], [-8.27, -5],
      [8.27, -5], [8.27, -2.5], [8.27, 0], [8.27, 2.5], [8.27, 5]
    ]);
    assert.deepEqual([1, 4, 9, 10].map((pin) => record.symbolPinMap[pin]),
      ["Primary start", "Auxiliary start", "Secondary 1 start", "Secondary 2 start"]);
    assert.equal(record.breadboard.compatible, false);
    assert.equal(record.simulationModel.status, "not-modelled");
  }
});

test("Coilcraft PoE variants preserve pin 1 and the required PCB winding ties", async () => {
  const load = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
  const { records } = await load("../library/parts-ledger.json");
  for (const [id, pinCount, x, y, ties] of [
    ["poe40q-33ed", 10, -8.27, -5, "9, 10; 6, 7"],
    ["poe51q-48ed", 10, -8.27, -5, null],
    ["poe62f-33ed", 12, -13.46, -7.5, "1, 2; 3, 4; 10, 11, 12; 7, 8, 9"],
    ["poe71f-48ed", 12, -13.46, -7.5, "1, 2; 3, 4; 10, 11, 12; 7, 8, 9"]
  ]) {
    const record = records.find((part) => part.id === `coilcraft.${id}`);
    const footprint = await load(`../${record.footprintEvidence.assetPath}`);
    assert.equal(footprint.pads.length, pinCount);
    assert.deepEqual(footprint.pads[0], { number: "1", xMm: x, yMm: y });
    assert.deepEqual(footprint.pads.at(-1), { number: String(pinCount), xMm: -x, yMm: y });
    assert.equal(footprint.limitations.find((line) => line.startsWith("Connect terminals")),
      ties ? `Connect terminals together on the PCB in each group: ${ties}.` : undefined);
    assert.equal(record.simulationModel.status, "not-modelled");
  }
});

test("Coilcraft PoE package variants preserve omitted lands and winding starts", async () => {
  const load = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
  const { records } = await load("../library/parts-ledger.json");
  const poEParts = records.filter((part) => part.evidenceNote === "library/evidence/coilcraft.poe-power-transformers.md");
  assert.equal(poEParts.length, 66);
  assert.ok(poEParts.every((part) => part.symbolAsset && part.footprintAsset));
  for (const [id, pinCount, firstPadY, starts] of [
    ["poe30p-33ld", 8, 3.75, [3, 2, 6, 5]],
    ["poe70p-33ld", 8, 3.75, [3, 2, 6, 5]],
    ["poe13p-33ld", 10, 5, [3, 2, 8, 7]],
    ["poe60f-33ld", 10, -6.25, [1, 2, 3, 5, 6]],
    ["poe60d-33ld", 12, -6.25, [5, 4, 6, 11, 10]]
  ]) {
    const part = poEParts.find((record) => record.id === `coilcraft.${id}`);
    const footprint = await load(`../${part.footprintEvidence.assetPath}`);
    assert.equal(footprint.pads.length, pinCount);
    assert.equal(footprint.pads[0].yMm, firstPadY);
    assert.ok(starts.every((pin) => part.symbolPinMap[pin].endsWith(" start")));
    if (id.startsWith("poe60f")) {
      assert.ok(footprint.pads.every(({ number }) => number !== "4" && number !== "9"));
    }
  }
});

test("FCT1 variants preserve numbered lands and the D3SL sync winding", async () => {
  const load = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
  const { records } = await load("../library/parts-ledger.json");
  for (const [code, count, y, span] of [
    ["33m22sld", 10, 5, 16.54],
    ["33d3sld", 12, -7.5, 26.92],
    ["33l2sld", 8, -3.75, 13.71]
  ]) {
    const record = records.find((part) => part.id === `coilcraft.fct1-${code}`);
    const footprint = await load(`../${record.footprintEvidence.assetPath}`);
    assert.equal(footprint.pads.length, count);
    assert.deepEqual(footprint.pads[0], { number: "1", xMm: -span / 2, yMm: y });
    assert.deepEqual(footprint.pads.at(-1), { number: String(count), xMm: span / 2, yMm: y });
    if (code === "33d3sld") {
      assert.deepEqual([record.symbolPinMap[8], record.symbolPinMap[7]], ["Sync start", "Sync end"]);
    }
  }
});

test("BZX84 reflow footprints preserve the top-view pinout and copper land geometry", async () => {
  const load = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
  const { records } = await load("../library/parts-ledger.json");
  const diodes = records.filter((record) => record.evidenceNote === "library/evidence/nexperia.bzx84.md");
  assert.equal(diodes.length, 95);
  for (const diode of diodes) {
    const footprint = await load(`../${diode.footprintEvidence.assetPath}`);
    assert.deepEqual(footprint.padPattern, {
      shape: "rectangle", widthMm: 0.6, heightMm: 0.7, pitchMm: 1.9, rowCenterSpacingMm: 2
    });
    assert.deepEqual(footprint.pads, [
      { number: "1", xMm: -0.95, yMm: 1 },
      { number: "2", xMm: 0.95, yMm: 1 },
      { number: "3", xMm: 0, yMm: -1 }
    ]);
    assert.deepEqual(diode.symbolPinMap, { 1: "Anode", 2: "No connection", 3: "Cathode" });
    assert.equal(diode.simulationModel.status, "not-modelled");
  }
});

test("BZX384 and BZX585 preserve cathode polarity and distinct reflow geometry", async () => {
  const load = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
  const { records } = await load("../library/parts-ledger.json");
  for (const [series, count, widthMm, spacing] of [
    ["bzx384", 91, 0.6, 2.2],
    ["bzx585", 54, 0.5, 1.4]
  ]) {
    const batch = records.filter((record) => record.evidenceNote === `library/evidence/nexperia.${series}.md`);
    assert.equal(batch.length, count);
    for (const record of batch) {
      const footprint = await load(`../${record.footprintEvidence.assetPath}`);
      assert.deepEqual(record.symbolPinMap, { 1: "Cathode", 2: "Anode" });
      assert.deepEqual(footprint.padPattern, {
        shape: "rectangle", widthMm, heightMm: 0.6, rowCenterSpacingMm: spacing
      });
      assert.deepEqual(footprint.pads, [
        { number: "1", xMm: -spacing / 2, yMm: 0 },
        { number: "2", xMm: spacing / 2, yMm: 0 }
      ]);
    }
  }
});

test("BZX84W uses the SOT323 reflow dimensions and pin orientation", async () => {
  const load = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
  const { records } = await load("../library/parts-ledger.json");
  const diodes = records.filter((record) => record.evidenceNote === "library/evidence/nexperia.bzx84w.md");
  assert.equal(diodes.length, 63);
  for (const diode of diodes) {
    const footprint = await load(`../${diode.footprintEvidence.assetPath}`);
    assert.deepEqual(diode.symbolPinMap, { 1: "Anode", 2: "No connection", 3: "Cathode" });
    assert.deepEqual(footprint.padPattern, {
      shape: "rectangle", widthMm: 0.55, heightMm: 0.6, pitchMm: 1.3, rowCenterSpacingMm: 1.85
    });
    assert.deepEqual(footprint.pads, [
      { number: "1", xMm: 0.925, yMm: 0.65 },
      { number: "2", xMm: 0.925, yMm: -0.65 },
      { number: "3", xMm: -0.925, yMm: 0 }
    ]);
  }
});

test("BZT52 maps cathode to pin 1 and uses copper dimensions from the SOD123 drawing", async () => {
  const load = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
  const { records } = await load("../library/parts-ledger.json");
  const diodes = records.filter((record) => record.evidenceNote === "library/evidence/nexperia.bzt52.md");
  assert.equal(diodes.length, 111);
  for (const diode of diodes) {
    const footprint = await load(`../${diode.footprintEvidence.assetPath}`);
    assert.deepEqual(diode.symbolPinMap, { 1: "Cathode", 2: "Anode" });
    assert.deepEqual(footprint.padPattern, {
      shape: "rectangle", widthMm: 0.91, heightMm: 1.22, rowCenterSpacingMm: 3.27
    });
    assert.deepEqual(footprint.pads, [
      { number: "1", xMm: -1.635, yMm: 0 },
      { number: "2", xMm: 1.635, yMm: 0 }
    ]);
  }
});

test("BZX38450 and BZX884 preserve package-specific copper shapes", async () => {
  const load = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
  const { records } = await load("../library/parts-ledger.json");
  const diodes = records.filter((record) => record.evidenceNote === "library/evidence/nexperia.bzx38450-bzx884.md");
  assert.equal(diodes.length, 197);
  const patterns = {
    SOD323: { shape: "rectangle", widthMm: 0.6, heightMm: 0.6, rowCenterSpacingMm: 2.2 },
    SOD882: { shape: "rounded-rectangle", widthMm: 0.4, heightMm: 0.7, cornerRadiusMm: 0.05, rowCenterSpacingMm: 0.7 }
  };
  for (const diode of diodes) {
    const footprint = await load(`../${diode.footprintEvidence.assetPath}`);
    const expected = patterns[diode.package];
    const halfSpacing = expected.rowCenterSpacingMm / 2;
    assert.deepEqual(diode.symbolPinMap, { 1: "Cathode", 2: "Anode" });
    assert.deepEqual(footprint.padPattern, expected);
    assert.deepEqual(footprint.pads, [
      { number: "1", xMm: -halfSpacing, yMm: 0 },
      { number: "2", xMm: halfSpacing, yMm: 0 }
    ]);
  }
});

test("ST D²PAK triacs map A2 to the tab land in the recommended footprint", async () => {
  const load = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
  const ledger = await load("../library/parts-ledger.json");
  const records = ledger.records.filter((row) =>
    row.datasheet?.url.endsWith("/btb16.pdf") && row.package === "D²PAK");
  assert.equal(records.length, 6);
  for (const record of records) {
    const footprint = await load(`../${record.footprintEvidence.assetPath}`);
    assert.deepEqual(record.symbolPinMap, { 1: "A1", 2: "A2", 3: "G" });
    assert.deepEqual(record.footprintPadMap, { 1: "1", 2: "2", 3: "3" });
    assert.deepEqual(footprint.pads, [
      { number: "1", xMm: 10.6, yMm: 2.54, widthMm: 3.7, heightMm: 1.3, shape: "rectangle" },
      { number: "2", xMm: 0, yMm: 0, widthMm: 8.9, heightMm: 10.3, shape: "rectangle" },
      { number: "3", xMm: 10.6, yMm: -2.54, widthMm: 3.7, heightMm: 1.3, shape: "rectangle" }
    ]);
  }
});

test("Studio routes and exports the ST D²PAK A2 tab as a single copper land", async () => {
  const { addComponent, connectPins, createEmptyProject } = await import("../js/core.mjs");
  const { rotatePcbFootprint } = await import("../js/pcb-rotate.mjs");
  let project = addComponent(createEmptyProject(), "st.t1635-600g");
  const rotated = rotatePcbFootprint(project, project.components[0].instanceId, 90);
  assert.equal(rotated.status, "complete");
  const rotatedExport = exportPcbFabrication(rotated.project);
  assert.deepEqual(rotatedExport.drc.errors, ["At least one routed copper net is required."]);
  project = addComponent(project, "st.t1610-600g-tr");
  const [first, second] = project.components;
  project = connectPins(project, `${first.instanceId}:2`, `${second.instanceId}:2`);
  const [{ id: netId }] = project.nets;
  const tabs = project.pcbFabrication.pads.filter(pad => pad.netId === netId);
  assert.deepEqual(tabs.map(pad => [pad.instanceId, pad.pin, pad.widthMm, pad.heightMm]), [
    [first.instanceId, "2", 8.9, 10.3],
    [second.instanceId, "2", 8.9, 10.3]
  ]);
  const route = {
    netId, layer: "F.Cu", widthMm: 0.25,
    pointsMm: tabs.map(({ xMm, yMm }) => [xMm, yMm])
  };
  project.pcbFabrication.routes.push(route);
  const preview = renderPcbPreviewSvg(project);
  for (const { instanceId } of [first, second]) {
    assert.ok(preview.includes(`data-pcb-pad="${instanceId}:2" data-pcb-net="${netId}"`));
  }
  const exported = exportPcbFabrication(project);
  assert.equal(exported.status, "passed", exported.drc.errors.join("\n"));
  assert.match(exported.files["board-F_Cu.gbr"], /R,8\.9X10\.3/);
  assert.match(exported.files["board-F_Cu.gbr"], /R,3\.7X1\.3/);

  const malformed = structuredClone(project);
  const alteredTab = malformed.pcbFabrication.pads.find(pad => pad.instanceId === first.instanceId && pad.pin === "2");
  alteredTab.widthMm = 8;
  const altered = exportPcbFabrication(malformed);
  assert.equal(altered.status, "blocked");
  assert.match(altered.drc.errors.join("\n"), /source-backed D²PAK land pattern/);

  const missingGate = structuredClone(project);
  missingGate.pcbFabrication.pads = missingGate.pcbFabrication.pads.filter(pad =>
    pad.instanceId !== first.instanceId || pad.pin !== "3");
  assert.match(exportPcbFabrication(missingGate).drc.errors.join("\n"), /source-backed D²PAK land pattern/);

  const gate = project.pcbFabrication.pads.find(pad => pad.instanceId === first.instanceId && pad.pin === "3");
  route.pointsMm.splice(1, 0, [gate.xMm, gate.yMm]);
  const collision = exportPcbFabrication(project);
  assert.equal(collision.status, "blocked");
  assert.match(collision.drc.errors.join("\n"), /clearance|short/i);

  project.pcbFabrication.routes.pop();
  const disconnected = exportPcbFabrication(project);
  assert.equal(disconnected.status, "blocked");
  assert.match(disconnected.drc.errors.join("\n"), /has physical pads but no copper route/);
});

test("ST D²PAK regulator test coupon exports the OUT tab geometry", async () => {
  const { addComponent, connectPins, createEmptyProject } = await import("../js/core.mjs");
  let project = createEmptyProject();
  project.pcbFabrication = {
    board: { widthMm: 60, heightMm: 40, copperLayers: ["F.Cu"], minimumClearanceMm: 0.2 },
    parts: [], pads: [], routes: []
  };
  project = addComponent(project, "st.lm217d2t-tr");
  project = addComponent(project, "st.lm317d2t-tr");
  const [first, second] = project.components;
  project = connectPins(project, `${first.instanceId}:2`, `${second.instanceId}:2`);
  const [{ id: netId }] = project.nets;
  const tabs = project.pcbFabrication.pads.filter(pad => pad.netId === netId);
  assert.deepEqual(tabs.map(pad => [pad.pin, pad.widthMm, pad.heightMm]), [
    ["2", 12.2, 9.75], ["2", 12.2, 9.75]
  ]);
  project.pcbFabrication.routes.push({
    netId, layer: "F.Cu", widthMm: 0.25,
    pointsMm: tabs.map(({ xMm, yMm }) => [xMm, yMm])
  });
  const preview = renderPcbPreviewSvg(project);
  assert.ok(preview.includes(`data-pcb-pad="${first.instanceId}:2" data-pcb-net="${netId}"`));
  const exported = exportPcbFabrication(project);
  assert.equal(exported.status, "passed", exported.drc.errors.join("\n"));
  assert.match(exported.files["board-F_Cu.gbr"], /R,12\.2X9\.75/);
  assert.match(exported.files["board-F_Cu.gbr"], /R,1\.6X3\.5/);

  tabs[0].widthMm = 8.9;
  const altered = exportPcbFabrication(project);
  assert.equal(altered.status, "blocked");
  assert.match(altered.drc.errors.join("\n"), /including OUT on the tab/);
});

test("ST SOT-223 regulator exports both output lands on one routed net", async () => {
  const { addComponent, connectPins, createEmptyProject } = await import("../js/core.mjs");
  for (const id of ["st.lm317s-tr", "st.lm317bs-tr"]) {
    let project = addComponent(createEmptyProject(), id);
    const [{ instanceId }] = project.components;
    project = connectPins(project, `${instanceId}:2`, `${instanceId}:4`);
    const [{ id: netId }] = project.nets;
    const outputPads = project.pcbFabrication.pads.filter(pad => pad.netId === netId);
    assert.deepEqual(outputPads.map(pad => pad.number), ["2", "4"]);
    project.pcbFabrication.routes.push({
      netId, layer: "F.Cu", widthMm: 0.25,
      pointsMm: outputPads.map(({ xMm, yMm }) => [xMm, yMm])
    });
    const preview = renderPcbPreviewSvg(project);
    for (const pin of ["2", "4"]) {
      assert.ok(preview.includes(`data-pcb-pad="${instanceId}:${pin}" data-pcb-net="${netId}"`));
    }
    const exported = exportPcbFabrication(project);
    assert.equal(exported.status, "passed", exported.drc.errors.join("\n"));
    assert.match(exported.files["board-F_Cu.gbr"], /R,3\.3X1\.5/);
    assert.match(exported.files["board-F_Cu.gbr"], /R,1\.2X1\.5/);
    project.pcbFabrication.pads.find(pad => pad.pin === "1").xMm -= 0.5;
    const altered = exportPcbFabrication(project);
    assert.equal(altered.status, "blocked");
    assert.match(altered.drc.errors.join("\n"), /source-backed SOT-223 land pattern/);
  }
});

test("ST SO-8 regulator exports four routed output lands and retains unwired NC lands", async () => {
  const { addComponent, connectPins, createEmptyProject } = await import("../js/core.mjs");
  const outputPins = ["2", "3", "6", "7"];
  for (const id of ["st.lm217ld13tr", "st.lm317ld13tr"]) {
    let project = addComponent(createEmptyProject(), id);
    const [{ instanceId }] = project.components;
    const endpoint = pin => `${instanceId}:${pin}`;
    for (const pin of outputPins.slice(1)) project = connectPins(project, endpoint("2"), endpoint(pin));
    const [{ id: netId }] = project.nets;
    const outputPads = project.pcbFabrication.pads.filter(pad => pad.netId === netId);
    assert.deepEqual(outputPads.map(pad => pad.number), outputPins);
    assert.deepEqual(project.pcbFabrication.pads.filter(pad => ["5", "8"].includes(pad.pin)).map(pad => pad.netId), ["NC", "NC"]);
    const route = {
      netId, layer: "F.Cu", widthMm: 0.25,
      pointsMm: outputPads.map(({ xMm, yMm }) => [xMm, yMm])
    };
    project.pcbFabrication.routes.push(route);
    const preview = renderPcbPreviewSvg(project);
    for (const pin of outputPins) {
      assert.ok(preview.includes(`data-pcb-pad="${instanceId}:${pin}" data-pcb-net="${netId}"`));
    }
    const result = exportPcbFabrication(project);
    assert.equal(result.status, "passed", result.drc.errors.join("\n"));
    const copper = result.files["board-F_Cu.gbr"];
    assert.match(copper, /R,1\.4X0\.6/);
    assert.equal((copper.match(/D03\*/g) ?? []).length, 8);

    route.pointsMm.pop();
    const incomplete = exportPcbFabrication(project);
    assert.equal(incomplete.status, "blocked");
    assert.match(incomplete.drc.errors.join("\n"), /\.7 .*not reached/);
  }
});

test("BCP SOT223 copper assets preserve both routed collector pads in the native PCB format", async () => {
  const load = async (path) => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
  const ledger = await load("../library/parts-ledger.json");
  const records = ledger.records.filter((record) => record.evidenceNote === "library/evidence/nexperia.bcp-sot223.md");
  assert.equal(records.length, 9);

  for (const record of records) {
    const footprint = await load(`../${record.footprintEvidence.assetPath}`);
    assert.deepEqual(record.symbolPinMap, { 1: "Base", 2: "Collector", 3: "Emitter", 4: "Collector tab" });
    assert.deepEqual(footprint.pads.map(({ number, xMm, yMm, widthMm, heightMm }) =>
      [number, xMm, yMm, widthMm, heightMm]), [
      ["1", -2.3, 3.05, 1.3, 1.3],
      ["2", 0, 3.05, 1.3, 1.3],
      ["3", 2.3, 3.05, 1.3, 1.3],
      ["4", 0, -3.05, 3.6, 1.3]
    ]);

    const collectorPins = ["2", "4"];
    const pads = Object.entries(record.footprintPadMap).map(([pin, number]) => {
      const land = footprint.pads.find((pad) => pad.number === number);
      return {
        ...land, pin, xMm: 10 + land.xMm, yMm: 10 + land.yMm,
        instanceId: "q1", reference: "Q1", technology: "smd",
        netId: collectorPins.includes(pin) ? "COLLECTOR" : "NC"
      };
    });
    const project = {
      components: [{ instanceId: "q1", reference: "Q1", libraryId: record.id, value: record.manufacturerPartNumber }],
      nets: [{ id: "COLLECTOR", endpoints: collectorPins.map((pin) => `q1:${pin}`) }],
      pcbFabrication: {
        board: { widthMm: 20, heightMm: 20, copperLayers: ["F.Cu"], minimumClearanceMm: 0.2 },
        parts: [{ instanceId: "q1", reference: "Q1", footprint: "SOT223", technology: "smd" }],
        pads,
        routes: [{
          netId: "COLLECTOR", layer: "F.Cu", widthMm: 0.25,
          pointsMm: pads.filter((pad) => pad.netId === "COLLECTOR").map(({ xMm, yMm }) => [xMm, yMm])
        }]
      }
    };
    const preview = renderPcbPreviewSvg(project);
    assert.match(preview, /data-pcb-pad="q1:2" data-pcb-net="COLLECTOR"/);
    assert.match(preview, /data-pcb-pad="q1:4" data-pcb-net="COLLECTOR"/);

    const exported = exportPcbFabrication(project);
    assert.equal(exported.status, "passed", exported.drc.errors.join("\n"));
    assert.match(exported.files["board-F_Cu.gbr"], /R,3\.6X1\.3/);
    assert.match(exported.files["board-F_Cu.gbr"], /R,1\.3X1\.3/);

    project.pcbFabrication.routes.length = 0;
    const disconnected = exportPcbFabrication(project);
    assert.equal(disconnected.status, "blocked");
    assert.match(disconnected.drc.errors.join("\n"), /Net COLLECTOR has physical pads but no copper route/);
  }
});

test("BCX SOT89 reflow copper keeps one connected, stepped collector terminal", async () => {
  const { validCompositePad } = await import("../js/pcb-pad-geometry.mjs");
  const load = async path => JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
  const ledger = await load("../library/parts-ledger.json");
  const rows = ledger.records.filter(record => record.evidenceNote === "library/evidence/nexperia.bcx-sot89.md");
  assert.equal(rows.length, 12);
  for (const row of rows) {
    const asset = await load(`../${row.footprintEvidence.assetPath}`);
    assert.deepEqual(row.footprintPadMap, { 1: "1", 2: "2", 3: "3" });
    const [emitter, collector, base] = asset.pads;
    assert.deepEqual([emitter.xMm, base.xMm], [1.5, -1.5]);
    assert.deepEqual(collector.copperRects, [
      { dxMm: 0, dyMm: -2.675, widthMm: 2, heightMm: 2.75 },
      { dxMm: 0, dyMm: -0.375, widthMm: 0.7, heightMm: 1.85 }
    ]);
    assert.ok(validCompositePad(collector));
    collector.copperRects[0].dyMm -= 0.01;
    assert.equal(validCompositePad(collector), false);
  }
});

test("native PCB keeps the SOT89 collector as one terminal with exact copper in preview and Gerber", async () => {
  const { rotatePcbFootprint } = await import("../js/pcb-rotate.mjs");
  const { movePcbFootprint } = await import("../js/pcb-edit.mjs");
  const { segmentPadGap } = await import("../js/pcb-copper.mjs");
  const asset = JSON.parse(await readFile(new URL("../library/assets/footprints/nexperia.bcx51-115/footprint.json", import.meta.url), "utf8"));
  const pads = asset.pads.map(pad => ({
    ...pad, xMm: pad.xMm + 9, yMm: pad.yMm + 6, instanceId: "q1", reference: "Q1",
    pin: pad.number, technology: "smd", netId: "NC"
  }));
  pads[1].netId = "C";
  pads.push({ instanceId: "tp1", reference: "TP1", pin: "1", number: "1", technology: "smd", xMm: 9, yMm: 15, widthMm: 1, heightMm: 1, netId: "C" });
  const project = {
    components: [{ instanceId: "q1", reference: "Q1", value: "BCX51,115" }, { instanceId: "tp1", reference: "TP1", value: "collector test point" }],
    nets: [{ id: "C", endpoints: ["q1:2", "tp1:1"] }],
    pcbFabrication: {
      board: { widthMm: 20, heightMm: 20, copperLayers: ["F.Cu"], minimumClearanceMm: 0.2 },
      parts: [{ instanceId: "q1", reference: "Q1", footprint: "SOT89", technology: "smd" }, { instanceId: "tp1", reference: "TP1", footprint: "SMD test pad", technology: "smd" }],
      routes: [{ netId: "C", layer: "F.Cu", widthMm: 0.25, pointsMm: [[9, pads[1].yMm], [9, 15]] }], pads
    }
  };
  const svg = renderPcbPreviewSvg(project);
  assert.equal((svg.match(/data-pcb-pad="q1:2"/g) ?? []).length, 1);
  assert.equal((svg.match(/class="pcb-pad-smd"/g) ?? []).length, 5);
  const output = exportPcbFabrication(project);
  assert.equal(output.status, "passed", output.drc.errors.join("\n"));
  const copper = output.files["board-F_Cu.gbr"];
  assert.match(copper, /R,2X2\.75/);
  assert.match(copper, /R,0\.7X1\.85/);
  assert.equal((copper.match(/D03\*/g) ?? []).length, 5);
  assert.equal(segmentPadGap([9.95, 7], [9.95, 8], pads[1]), 0);
  assert.ok(segmentPadGap([9.95, 9.1], [9.95, 9.8], pads[1]) > 0.3);
  assert.equal(movePcbFootprint(project, "q1", { x: 0, y: -6.01 }).code, "OUT_OF_BOUNDS");
  const rotated = rotatePcbFootprint(project, "q1", 90);
  assert.equal(rotated.status, "complete");
  assert.equal(rotated.project.pcbFabrication.pads[1].copperRects[0].widthMm, 2.75);
  assert.equal(rotated.project.pcbFabrication.pads[1].copperRects[0].dxMm, 2.675);

  pads[1].copperRects[0].dyMm -= 0.01;
  assert.equal(exportPcbFabrication(project).status, "blocked");
});

test("square plated copper renders and flashes on both layers with a round drill", async () => {
  const { segmentPadGap } = await import("../js/pcb-copper.mjs");
  const square = { instanceId: "u1", reference: "U1", pin: "1", number: "1", technology: "through-hole",
    copperShape: "square", diameterMm: 1.6, drillMm: 0.8, xMm: 5, yMm: 5, netId: "N1" };
  const round = { ...square, copperShape: "round", pin: "2", number: "2", xMm: 10 };
  const project = {
    components: [{ instanceId: "u1", reference: "U1", value: "PDIP-8 fixture" }],
    nets: [{ id: "N1", endpoints: ["u1:1", "u1:2"] }],
    pcbFabrication: {
      board: { widthMm: 20, heightMm: 20, copperLayers: ["F.Cu", "B.Cu"], minimumClearanceMm: 0.2 },
      parts: [{ instanceId: "u1", reference: "U1", footprint: "PDIP-8", technology: "through-hole" }],
      pads: [square, round],
      routes: [{ netId: "N1", layer: "B.Cu", widthMm: 0.25, pointsMm: [[5, 5], [10, 5]] }]
    }
  };
  assert.equal(segmentPadGap([5.7, 5.7], [5.75, 5.75], square), 0);
  assert.ok(segmentPadGap([5.7, 5.7], [5.75, 5.75], {...square, copperShape: "round"}) > 0);
  const preview = renderPcbPreviewSvg(project);
  assert.match(preview, /<rect class="pcb-pad-through-hole"/);
  assert.match(preview, /<circle class="pcb-pad-drill"/);
  const exported = exportPcbFabrication(project);
  assert.equal(exported.status, "passed", exported.drc.errors.join("\n"));
  for (const layer of ["F", "B"]) {
    assert.match(exported.files["board-" + layer + "_Cu.gbr"], /R,1\.6X1\.6/);
    assert.match(exported.files["board-" + layer + "_Cu.gbr"], /C,1\.6/);
  }
  assert.match(exported.files["board-PTH.drl"], /T01C0\.8/);
  square.copperShape = "unsupported";
  assert.equal(exportPcbFabrication(project).status, "blocked");
});
