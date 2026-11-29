import assert from "node:assert/strict";
import test from "node:test";
import { findNativeSamtecHeader } from "../js/native-samtec-headers.mjs";
import { MANUFACTURER_PART_RECORDS, getManufacturerPartEvidenceSummary, searchManufacturerParts } from "../js/part-catalogue.mjs";

test("manufacturer evidence shows BCP pad identities and the breadboard adapter requirement", () => {
  const [record] = searchManufacturerParts("BCP51-10,135");
  const summary = getManufacturerPartEvidenceSummary(record);
  assert.deepEqual(summary.pinMap.map(({ pin, name, pad }) => [pin, name, pad]), [
    ["1", "Base", "1"], ["2", "Collector", "2"], ["3", "Emitter", "3"], ["4", "Collector tab", "4"]
  ]);
  assert.match(summary.breadboardAdapter, /PA0174C SOT223-4 to DIP-4.*collector \(2 and 4\)/);
  assert.equal(summary.verified, false);
  assert.equal(summary.simulationStatus, "not-modelled");
});

test("manufacturer evidence search returns the exact BSS138BK record queued for review", () => {
  const matches = searchManufacturerParts("bss138bk").filter(record => record.id === "nexperia.bss138bk");
  assert.equal(matches.length, 1);
  assert.equal(matches[0].id, "nexperia.bss138bk");
  const summary = getManufacturerPartEvidenceSummary(matches[0]);
  assert.equal(summary.status, "in-review");
  assert.equal(summary.verified, false);
  assert.equal(summary.requiresHumanReview, true);
  assert.equal(summary.simulationStatus, "not-modelled");
  assert.deepEqual(summary.evidenceBlockerCodes, []);
  assert.equal(summary.readyForHumanReview, true);
  assert.equal(summary.evidenceBlocked, false);
  assert.ok(summary.pinMap.length > 0);
  assert.ok(summary.ratings.length > 0);
  assert.equal(summary.footprintEvidencePath, matches[0].footprintEvidence.assetPath);
  assert.equal(summary.datasheetChecksumPresent, true);
});

test("manufacturer evidence browser provides a searchable review snapshot for every ledger record", () => {
  assert.equal(MANUFACTURER_PART_RECORDS.length, 12268);
  assert.equal(searchManufacturerParts("Texas Instruments").length, 23);
  assert.equal(searchManufacturerParts("Texas LM555CN/NOPB").length, 1);
  assert.equal(searchManufacturerParts("LM555 Texas")[0].id, "ti.lm555p");
  assert.equal(searchManufacturerParts("no-such-manufacturer-part").length, 0);
  assert.ok(MANUFACTURER_PART_RECORDS.every((record) => getManufacturerPartEvidenceSummary(record).verified === (record.verificationStatus === "verified")));
  const reviewReady = getManufacturerPartEvidenceSummary(MANUFACTURER_PART_RECORDS.find((record) => record.id === "ti.lm555p"));
  assert.equal(reviewReady.status, "in-review");
  assert.equal(reviewReady.readyForHumanReview, true);
  assert.equal(reviewReady.evidenceBlocked, false);
  assert.equal(reviewReady.verified, false);
});

test("SN74HC04N footprint remains educational while the record is queued for review", () => {
  const record = MANUFACTURER_PART_RECORDS.find((part) => part.id === "ti.sn74hc04n");
  const summary = getManufacturerPartEvidenceSummary(record);
  assert.equal(record.verificationStatus, "in-review");
  assert.equal(record.modelStatus, "not-modelled");
  assert.equal(record.footprintAsset.designStatus, "educational-candidate");
  assert.equal(Object.keys(record.footprintPadMap).length, 14);
  assert.equal(summary.readyForHumanReview, true);
  assert.deepEqual(summary.evidenceBlockerCodes, []);
});

test("SN74HC02N queued educational footprint preserves the pin map", () => {
  const record = MANUFACTURER_PART_RECORDS.find((part) => part.id === "ti.sn74hc02n");
  assert.equal(record.verificationStatus, "in-review");
  assert.equal(record.footprintAsset.designStatus, "educational-candidate");
  assert.equal(Object.keys(record.footprintPadMap).length, 14);
  assert.deepEqual(record.footprintPadMap, Object.fromEntries(Array.from({ length: 14 }, (_, index) => [String(index + 1), String(index + 1)])));
  assert.match(record.footprintEvidence.designNote, /not TI land-pattern recommendations/);
});

test("2N3904BU educational footprint follows onsemi lead numbering", () => {
  const record = MANUFACTURER_PART_RECORDS.find((part) => part.id === "onsemi.2n3904bu");
  assert.equal(record.verificationStatus, "in-review");
  assert.equal(record.footprintAsset.designStatus, "educational-candidate");
  assert.deepEqual(record.symbolPinMap, { "1": "Emitter", "2": "Base", "3": "Collector" });
  assert.deepEqual(record.footprintPadMap, { "1": "1", "2": "2", "3": "3" });
  assert.match(record.footprintEvidence.designNote, /not an onsemi board land pattern/);
});

test("LM358DT educational SO8 footprint maps all pins and discloses design defaults", () => {
  const record = MANUFACTURER_PART_RECORDS.find((part) => part.id === "st.lm358dt");
  assert.equal(record.verificationStatus, "in-review");
  assert.equal(record.footprintAsset.designStatus, "educational-candidate");
  assert.deepEqual(record.footprintPadMap, Object.fromEntries(Array.from({ length: 8 }, (_, index) => [String(index + 1), String(index + 1)])));
  assert.equal(record.footprintEvidence.sourceUrl, "https://www.st.com/resource/en/datasheet/lm358.pdf");
  assert.match(record.footprintEvidence.designNote, /does not publish the generated land pattern/);
});

test("1N4148 family symbol uses application connection IDs without claiming package lead numbers", () => {
  const record = MANUFACTURER_PART_RECORDS.find((part) => part.id === "nexperia.1n4148");
  assert.equal(record.verificationStatus, "candidate");
  assert.deepEqual(record.symbolPinMap, { "1": "A", "2": "K" });
  assert.deepEqual(record.symbolPinLabels, { "1": "A", "2": "K" });
  assert.equal(record.packageEvidence.package, "SOD27 (DO-35)");
  assert.match(record.warnings[0], /do not represent manufacturer physical lead numbers/);
});

test("1N4148 family footprint documents its application-selected pitch and pad IDs", () => {
  const record = MANUFACTURER_PART_RECORDS.find((part) => part.id === "nexperia.1n4148");
  assert.equal(record.verificationStatus, "candidate");
  assert.equal(record.footprintAsset.designStatus, "educational-candidate");
  assert.deepEqual(record.footprintPadMap, { "1": "1", "2": "2" });
  assert.match(record.footprintEvidence.designNote, /not a datasheet-defined footprint/);
});

test("1N4148 datasheet checksum is recorded without promoting the family candidate", () => {
  const record = MANUFACTURER_PART_RECORDS.find((part) => part.id === "nexperia.1n4148");
  assert.match(record.datasheet.sha256, /^[a-f0-9]{64}$/);
  assert.equal(record.datasheet.sha256Bytes, 124555);
  assert.equal(record.verificationStatus, "candidate");
  assert.equal(getManufacturerPartEvidenceSummary(record).readyForHumanReview, false);
});

test("SN74HC02N queued record retains the datasheet checksum", () => {
  const record = MANUFACTURER_PART_RECORDS.find((part) => part.id === "ti.sn74hc02n");
  assert.match(record.datasheet.sha256, /^[a-f0-9]{64}$/);
  assert.equal(record.datasheet.sha256Bytes, 2497827);
  assert.equal(record.verificationStatus, "in-review");
  assert.equal(getManufacturerPartEvidenceSummary(record).readyForHumanReview, true);
});

test("SN74HC04N queued record retains the datasheet checksum", () => {
  const record = MANUFACTURER_PART_RECORDS.find((part) => part.id === "ti.sn74hc04n");
  assert.equal(record.datasheet.sha256, "a48266c5ce3f22a87a30cd78b0fdb80e99820220534b215a11a9b67a35f41101");
  assert.equal(record.datasheet.sha256Bytes, 2153970);
  assert.equal(record.verificationStatus, "in-review");
  assert.equal(getManufacturerPartEvidenceSummary(record).readyForHumanReview, true);
});

test("2N3904BU retains the checksum and exact lifecycle evidence while queued", () => {
  const record = MANUFACTURER_PART_RECORDS.find((part) => part.id === "onsemi.2n3904bu");
  assert.equal(record.datasheet.sha256, "e2b2147b6e9608cc592e7178204f50ca65aaf5fe0dbcb5f30ed2d737ab7a4214");
  assert.equal(record.datasheet.sha256Bytes, 324812);
  assert.equal(record.verificationStatus, "in-review");
  const summary = getManufacturerPartEvidenceSummary(record);
  assert.equal(summary.readyForHumanReview, true);
  assert.deepEqual(summary.evidenceBlockerCodes, []);
  assert.equal(record.lifecycle, "active");
  assert.ok(!summary.evidenceBlockerCodes.includes("DATASHEET_CHECKSUM"));
});

test("Vishay CRCW order codes retain package-specific reel codes and candidate status", () => {
  const records = MANUFACTURER_PART_RECORDS.filter(part => part.id.startsWith("vishay.crcw"));
  assert.equal(records.length, 1336);
  const packagingBySize = {
    "0402": "ED", "0603": "EA", "0805": "EA", "1206": "EA",
    "1210": "EA", "1218": "EK", "2010": "EF", "2512": "EG"
  };
  for (const [size, reel] of Object.entries(packagingBySize)) {
    const group = records.filter(part => part.manufacturerPartNumber.startsWith(`CRCW${size}`));
    assert.equal(new Set(group.map(part => part.nominalResistanceOhms)).size, size === "1218" ? 153 : 169);
    const maximum = size === "1218" ? [2_200_000, "2M20"] : [10_000_000, "10M0"];
    assert.equal(Math.max(...group.map(part => part.nominalResistanceOhms)), maximum[0]);
    for (const [ohms, code] of [[1, "1R00"], [9.1, "9R10"], [10, "10R0"], [100, "100R"],
      [1000, "1K00"], [910000, "910K"], [1000000, "1M00"], maximum]) {
      const part = group.find(part => part.nominalResistanceOhms === ohms);
      assert.equal(part?.manufacturerPartNumber, `CRCW${size}${code}JN${reel}`);
    }
    for (const part of group) {
      const code = part.manufacturerPartNumber.slice(8, 12);
      const unit = code.match(/[RKM]/)?.[0];
      const decodedOhms = Number(code.replace(unit, ".") + { R: "e0", K: "e3", M: "e6" }[unit]);
      assert.equal(decodedOhms, part.nominalResistanceOhms);
      assert.ok(part.manufacturerPartNumber.endsWith(`JN${reel}`));
      assert.equal(part.verificationStatus, "candidate");
      assert.equal(part.simulationModel.status, "not-modelled");
    }
  }
});

test("KEMET C1210C candidates match their ordering codes and rated values", () => {
  const parts = MANUFACTURER_PART_RECORDS.filter(part => part.id.startsWith("kemet.c1210c"));
  assert.equal(parts.length, 3474);
  const capacitances = new Set(parts.map(part => part.nominalCapacitancePf));
  assert.equal(capacitances.size, 112);
  assert.equal(Math.min(...capacitances), 1);
  assert.equal(Math.max(...capacitances), 220000);
  assert.ok(!capacitances.has(100));
  assert.ok(capacitances.has(110));
  assert.ok(capacitances.has(910));
  assert.ok(capacitances.has(1000));
  assert.ok(!capacitances.has(2800));
  const voltageByCode = { 8: 10, 4: 16, 3: 25, 5: 50, 1: 100, 2: 200, A: 250 };
  const toleranceByCode = { F: 1, G: 2, J: 5, K: 10, M: 20 };
  const absoluteToleranceByCode = { B: 0.1, C: 0.25, D: 0.5 };
  for (const part of parts) {
    const fields = /^C1210C(\d{2})([0-4][FGJKM]|9[BCD])([843512A])GACTU$/.exec(part.manufacturerPartNumber);
    assert.ok(fields, part.manufacturerPartNumber);
    const [scale, toleranceCode] = fields[2];
    const absolute = scale === "9";
    const mantissa = Number(fields[1]);
    assert.equal(part.nominalCapacitancePf, absolute ? mantissa / 10 : mantissa * 10 ** Number(scale));
    assert.equal(part.tolerancePercent, toleranceByCode[toleranceCode]);
    assert.equal(part.tolerancePf, absoluteToleranceByCode[toleranceCode]);
    assert.equal(part.ratedVoltageVdc, voltageByCode[fields[3]]);
    assert.equal(part.verificationStatus, "candidate");
  }
  for (const [value, highestVoltage] of [[47000, 250], [56000, 100], [100000, 100],
    [120000, 50], [150000, 50], [180000, 25], [220000, 25]]) {
    const matching = parts.filter(part => part.nominalCapacitancePf === value);
    const expected = Object.values(voltageByCode).filter(voltage => voltage <= highestVoltage).sort((a, b) => a - b);
    assert.deepEqual([...new Set(matching.map(part => part.ratedVoltageVdc))].sort((a, b) => a - b), expected);
    assert.equal(matching.length, expected.length * 5);
  }
});

test("KEMET C1206C candidates follow the listed capacitance and voltage limits", () => {
  const parts = MANUFACTURER_PART_RECORDS.filter(part => part.id.startsWith("kemet.c1206c"));
  assert.equal(parts.length, 3379);
  const groups = Map.groupBy(parts, part => part.nominalCapacitancePf);
  assert.equal(groups.size, 109);
  assert.equal(Math.min(...groups.keys()), 1);
  assert.equal(Math.max(...groups.keys()), 100000);
  for (const [capacitance, group] of groups) {
    const voltageLimit = capacitance <= 22000 ? 250 : capacitance <= 47000 ? 100 : 50;
    const voltages = [10, 16, 25, 50, 100, 200, 250].filter(voltage => voltage <= voltageLimit);
    const absolute = capacitance < 10;
    assert.equal(group.length, voltages.length * (absolute ? 3 : 5));
    assert.deepEqual([...new Set(group.map(part => part.ratedVoltageVdc))].sort((a, b) => a - b),
      voltages);
    assert.deepEqual([...new Set(group.map(part => absolute ? part.tolerancePf : part.tolerancePercent))]
      .sort((a, b) => a - b), absolute ? [0.1, 0.25, 0.5] : [1, 2, 5, 10, 20]);
    assert.ok(group.every(part => absolute ? part.tolerancePercent === undefined : part.tolerancePf === undefined));
    assert.ok(group.every(part => part.package === "1206 chip capacitor" && part.verificationStatus === "candidate"));
  }
  assert.ok(parts.some(part => part.manufacturerPartNumber === "C1206C101F8GACTU"));
  assert.ok(parts.some(part => part.manufacturerPartNumber === "C1206C102MAGACTU"));
  assert.ok(parts.some(part => part.manufacturerPartNumber === "C1206C104J5GACTU"));
  assert.ok(parts.some(part => part.manufacturerPartNumber === "C1206C109B8GACTU"));
  assert.ok(parts.some(part => part.manufacturerPartNumber === "C1206C919DAGACTU"));
  assert.ok(!parts.some(part => part.manufacturerPartNumber === "C1206C104J1GACTU"));
});

test("KEMET C0603C candidates span the selected Table 1A ranges", () => {
  const parts = MANUFACTURER_PART_RECORDS.filter(part => part.id.startsWith("kemet.c0603c"));
  assert.equal(parts.length, 2219);
  const groups = Map.groupBy(parts, part => part.nominalCapacitancePf);
  assert.equal(groups.size, 73);
  assert.equal(Math.min(...groups.keys()), 1);
  assert.equal(Math.max(...groups.keys()), 1000);
  for (const [value, group] of groups) {
    const absolute = value < 10;
    const voltages = new Set(group.map(part => part.ratedVoltageVdc));
    const tolerances = new Set(group.map(part => absolute ? part.tolerancePf : part.tolerancePercent));
    assert.equal(group.length, absolute ? 21 : 35);
    assert.deepEqual(voltages, new Set([10, 16, 25, 50, 100, 200, 250]));
    assert.deepEqual(tolerances, new Set(absolute ? [0.1, 0.25, 0.5] : [1, 2, 5, 10, 20]));
    assert.ok(group.every(part => part.package === "0603 chip capacitor" && part.verificationStatus === "candidate"));
  }
  assert.ok(parts.some(part => part.manufacturerPartNumber === "C0603C109B8GACTU"));
  assert.ok(parts.some(part => part.manufacturerPartNumber === "C0603C102MAGACTU"));
});

test("all BCP records place their exact native schematic instance and show physical mapping gaps", async () => {
  const { connectPins, createEmptyProject, disconnectPin, findLibraryPart, parseProject, removeComponent, serializeProject, validateProject } = await import("../js/core.mjs");
  const { firstFreeComponentPlacement, commitComponentPlacement } = await import("../js/component-placement.mjs");
  const { schematicPinPoint } = await import("../js/schematic-pin-layout.mjs");
  const { renderSchematicSymbol } = await import("../js/schematic-symbols.mjs");
  const { projectComponentsForView } = await import("../js/view-projection.mjs");
  const { exportPcbFabrication } = await import("../js/pcb-export.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  const { validateBreadboardTopology, breadboardConnectionGroup } = await import("../js/breadboard-topology.mjs");
  const rows = MANUFACTURER_PART_RECORDS.filter((row) => row.evidenceNote === "library/evidence/nexperia.bcp-sot223.md");
  assert.equal(rows.length, 9);
  for (const row of rows) {
    const before = createEmptyProject();
    const draft = firstFreeComponentPlacement(before, row.id);
    const { project, instanceId } = commitComponentPlacement(before, draft);
    const component = parseProject(serializeProject(project)).components[0];
    assert.equal(component.instanceId, instanceId);
    assert.equal(component.libraryId, row.id);
    assert.equal(component.value, row.manufacturerPartNumber);
    assert.equal(validateProject(project).valid, true);
    const part = findLibraryPart(row.id);
    assert.deepEqual(part.pins, Object.keys(row.symbolPinMap));
    assert.equal(part.simulation, null);
    assert.match(renderSchematicSymbol(part), /C \(4\)/);
    const [x, y] = component.position.schematic;
    assert.deepEqual(schematicPinPoint(component, part.pins, "4"), { x: x + 108, y: y + 36, side: "right" });
    assert.equal(projectComponentsForView(project, "schematic").components[0].instanceId, instanceId);
    const breadboard = projectComponentsForView(project, "breadboard");
    assert.equal(breadboard.components[0].instanceId, instanceId);
    assert.deepEqual(breadboard.reconciliationItems, []);
    const holes = part.pins.map(pin => project.breadboard.pinHoles[instanceId + ":" + pin]);
    assert.deepEqual(holes, ["E2", "E3", "F3", "F2"]);
    assert.equal(new Set(holes.map(hole => breadboardConnectionGroup(hole))).size, 4);
    assert.equal(projectComponentsForView(project, "pcb").components[0].instanceId, instanceId);
    const { parts, pads } = project.pcbFabrication;
    assert.equal(parts[0].manufacturerPartNumber, row.manufacturerPartNumber);
    assert.deepEqual(pads.map(({ number, pin, netId }) => [number, pin, netId]), [
      ["1", "1", "NC"], ["2", "2", "NC"], ["3", "3", "NC"], ["4", "4", "NC"]
    ]);
    const collectors = [instanceId + ":2", instanceId + ":4"];
    const wired = connectPins(project, ...collectors);
    const analysis = runProjectAnalysis(wired);
    assert.equal(analysis.state, "blocked");
    assert.equal(analysis.result, null);
    assert.equal(analysis.scopeRecording, undefined);
    assert.equal(analysis.scopeDcRecording, undefined);
    assert.equal(analysis.diagnostics.analysisAttempted, false);
    assert.equal(analysis.errors[0].code, "BCP_MODEL_UNAVAILABLE");
    assert.ok(analysis.errors[0].message.includes(row.manufacturerPartNumber));
    const topology = validateBreadboardTopology(wired, { getPartPins: id => findLibraryPart(id)?.pins });
    assert.equal(topology.state, "complete");
    assert.equal(topology.nets[0].connected, true);
    const copper = wired.pcbFabrication.pads;
    assert.equal(copper[1].netId, wired.nets[0].id);
    assert.equal(copper[3].netId, wired.nets[0].id);
    assert.equal(exportPcbFabrication(wired).status, "blocked");
    wired.pcbFabrication.routes.push({
      netId: wired.nets[0].id, layer: "F.Cu", widthMm: 0.25,
      pointsMm: [copper[1], copper[3]].map(({ xMm, yMm }) => [xMm, yMm])
    });
    assert.match(exportPcbFabrication(wired).files["board-F_Cu.gbr"], /R,3\.6X1\.3/);
    assert.equal(disconnectPin(wired, collectors[0]).pcbFabrication.pads[3].netId, "NC");
    const removed = removeComponent(wired, instanceId);
    assert.deepEqual(removed.pcbFabrication.parts, []);
    assert.deepEqual(removed.pcbFabrication.pads, []);
    assert.deepEqual(removed.breadboard.pinHoles, {});
    const blocked = commitComponentPlacement({
      ...before, pcbFabrication: {
        board: { widthMm: 8, heightMm: 8, copperLayers: ["F.Cu"], minimumClearanceMm: 0.2 },
        pads: [], parts: [], routes: []
      }
    }, draft);
    assert.match(projectComponentsForView(blocked.project, "pcb").reconciliationItems[0].reason, /no clear position/);

    project.nets = [{ id: "C1", endpoints: [instanceId + ":2"] }, { id: "C2", endpoints: [instanceId + ":4"] }];
    assert.ok(validateProject(project).errors.some(({ rule }) => rule === "BCP_COLLECTOR_NET"));
    assert.equal(runProjectAnalysis(project).errors[0].code, "BCP_COLLECTOR_NET");
  }
});

test("BCP qualification compares signed model measurements with the exact gain grade", async () => {
  const { checkBcpModelMeasurements } = await import("../scripts/bcp-model-measurements.mjs");
  const measurements = sign => ({
    temperatureC: 25,
    gain150: { collectorMa: sign * 150, baseMa: sign * 150 / 200, vceV: sign * 2 },
    active500: { collectorMa: sign * 500, baseMa: sign * 10, vceV: sign * 2, vbeV: sign * 0.9 },
    saturation500: { collectorMa: sign * 500, baseMa: sign * 50, vceV: sign * 0.4 }
  });
  const pnp = checkBcpModelMeasurements("nexperia.bcp51-16-115", measurements(-1));
  assert.equal(pnp.passed, true);
  const narrowGrade = checkBcpModelMeasurements("nexperia.bcp56-10-115", measurements(1));
  assert.equal(narrowGrade.passed, false);
  assert.deepEqual(narrowGrade.checks.map(check => check.passed), [false, true, true, true]);
  assert.throws(() => checkBcpModelMeasurements("nexperia.bcp51-16-115", measurements(1)), /signed/);
  const highSaturation = measurements(1);
  highSaturation.saturation500.vceV = 0.6;
  assert.equal(checkBcpModelMeasurements("nexperia.bcp55-16-115", highSaturation).checks[2].passed, false);
});

test("BCX catalogue placement shares exact instance identity between schematic and composite PCB copper", async () => {
  const { addComponent, connectPins, createEmptyProject, findLibraryPart } = await import("../js/core.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  const { projectComponentsForView } = await import("../js/view-projection.mjs");
  const { schematicPinPoint } = await import("../js/schematic-pin-layout.mjs");
  const { renderSchematicSymbol } = await import("../js/schematic-symbols.mjs");
  const { exportPcbFabrication } = await import("../js/pcb-export.mjs");
  const rows = MANUFACTURER_PART_RECORDS.filter(row => row.evidenceNote === "library/evidence/nexperia.bcx-sot89.md");
  assert.equal(rows.length, 12);
  for (const row of rows) {
    let project = addComponent(createEmptyProject(), row.id);
    project = addComponent(project, row.id);
    const [first, second] = project.components;
    const [left, right] = project.pcbFabrication.parts;
    assert.equal(left.instanceId, first.instanceId);
    assert.equal(right.instanceId, second.instanceId);
    assert.equal(left.manufacturerPartNumber, row.manufacturerPartNumber);
    const definition = findLibraryPart(row.id);
    assert.deepEqual(definition.pins, Object.keys(row.symbolPinMap));
    assert.match(renderSchematicSymbol(definition), /E \(1\)/);
    assert.match(renderSchematicSymbol(definition), /B \(3\)/);
    assert.equal(schematicPinPoint(first, definition.pins, "3").side, "left");
    for (const view of ["schematic", "pcb"]) {
      assert.deepEqual(projectComponentsForView(project, view).components.map(part => part.instanceId), [first.instanceId, second.instanceId]);
    }
    assert.match(projectComponentsForView(project, "breadboard").reconciliationItems[0].reason, /PA0084 SOT89-to-DIP adapter/);
    assert.equal(runProjectAnalysis(project).errors[0].code, "BCX_MODEL_UNAVAILABLE");

    project = connectPins(project, first.instanceId + ":2", second.instanceId + ":2");
    const netId = project.nets[0].id;
    const collectors = project.pcbFabrication.pads.filter(pad => pad.netId === netId);
    assert.equal(collectors.length, 2);
    assert.ok(collectors.every(pad => pad.number === "2" && pad.copperRects.length === 2));
    assert.equal(exportPcbFabrication(project).status, "blocked");
    const pointsMm = collectors.map(({ xMm, yMm }) => [xMm, yMm]);
    const [[x1, y], [x2]] = pointsMm;
    project.pcbFabrication.routes.push({
      netId, layer: "F.Cu", widthMm: 0.25, pointsMm: [pointsMm[0], [x1, y+2], [x2, y+2], pointsMm[1]]
    });
    const output = exportPcbFabrication(project);
    assert.equal(output.status, "passed", output.drc.errors.join("\n"));
    assert.match(output.files["board-F_Cu.gbr"], /R,2X2\.75/);
  }
});

test("MOSFET native placement preserves numbered schematic terminals and exact PCB lands", async () => {
  const { addComponent, createEmptyProject, findLibraryPart, parseProject, serializeProject } = await import("../js/core.mjs");
  const { projectComponentsForView } = await import("../js/view-projection.mjs");
  const { schematicPinPoint } = await import("../js/schematic-pin-layout.mjs");
  const { renderSchematicSymbol } = await import("../js/schematic-symbols.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  const parts = MANUFACTURER_PART_RECORDS.filter(row => row.evidenceNote === "library/evidence/nexperia.small-signal-mosfet.md");
  assert.equal(parts.length, 3);
  for (const row of parts) {
    const project = parseProject(serializeProject(addComponent(createEmptyProject(), row.id)));
    const [instance] = project.components;
    const part = findLibraryPart(row.id);
    const pads = project.pcbFabrication.pads;
    assert.equal(project.pcbFabrication.parts[0].manufacturerPartNumber, row.manufacturerPartNumber);
    assert.deepEqual(part.pins, Object.keys(row.symbolPinMap));
    assert.deepEqual(pads.map(pad => [pad.instanceId, pad.pin, pad.number]), part.pins.map(pin => [instance.instanceId, pin, row.footprintPadMap[pin]]));
    const anchors = part.pins.map(pin => schematicPinPoint(instance, part.pins, pin));
    assert.ok(anchors.every(Boolean));
    assert.equal(new Set(anchors.map(({x,y}) => x + ":" + y)).size, part.pins.length);
    assert.equal(projectComponentsForView(project, "schematic").components[0].instanceId, instance.instanceId);
    assert.equal(projectComponentsForView(project, "pcb").components[0].instanceId, instance.instanceId);
    assert.match(projectComponentsForView(project, "breadboard").reconciliationItems[0].reason, /breakout/);
    assert.equal(runProjectAnalysis(project).errors[0].code, "MOSFET_MODEL_UNAVAILABLE");
    if (part.pins.length === 6) {
      assert.deepEqual(row.symbolPinMap, {1:"Source1", 2:"Gate1", 3:"Drain2", 4:"Source2", 5:"Gate2", 6:"Drain1"});
      assert.match(renderSchematicSymbol(part), /D1 \(6\)/);
      assert.match(renderSchematicSymbol(part), /D2 \(3\)/);
    }
  }
});

test("EEPROM catalogue placement keeps physical pad numbering and detects wired no-connect pins", async () => {
  const { breadboardConnectionGroup, eepromBreadboardPlacement } = await import("../js/breadboard-topology.mjs");
  const { addComponent, connectPins, createEmptyProject, findLibraryPart, parseProject, serializeProject, validateProject } = await import("../js/core.mjs");
  const { projectComponentsForView } = await import("../js/view-projection.mjs");
  const { schematicPinPoint } = await import("../js/schematic-pin-layout.mjs");
  const { renderSchematicSymbol } = await import("../js/schematic-symbols.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  const parts = MANUFACTURER_PART_RECORDS.filter(row => row.evidenceNote === "library/evidence/microchip.pdip-i2c-eeprom.md");
  assert.equal(parts.length, 4);
  for (const row of parts) {
    const project = parseProject(serializeProject(addComponent(createEmptyProject(), row.id)));
    const [instance] = project.components;
    const part = findLibraryPart(row.id);
    const { parts: physical, pads } = project.pcbFabrication;
    const summary = getManufacturerPartEvidenceSummary(row);
    assert.equal(summary.runtimeModel?.scope, "Ideal single-byte write/read fixture");
    assert.equal(summary.verified, false);
    assert.match(runProjectAnalysis(project).message, /single-byte I²C transaction fixture/);
    assert.equal(physical[0].manufacturerPartNumber, row.manufacturerPartNumber);
    assert.equal(physical[0].designStatus, "educational-candidate");
    assert.deepEqual(pads.map(({instanceId, pin, number}) => [instanceId, pin, number]),
      part.pins.map(pin => [instance.instanceId, pin, row.footprintPadMap[pin]]));
    assert.deepEqual(pads.map(({copperShape, drillMm}) => [copperShape, drillMm]),
      [["square", 0.8], ...Array.from({length: 7}, () => ["round", 0.8])]);
    const anchors = part.pins.map(pin => schematicPinPoint(instance, part.pins, pin));
    assert.equal(new Set(anchors.map(({x,y}) => x + ":" + y)).size, 8);
    for (const view of ["schematic", "pcb"]) {
      assert.equal(projectComponentsForView(project, view).components[0].instanceId, instance.instanceId);
    }
    const breadboard = projectComponentsForView(project, "breadboard");
    if (row.manufacturerPartNumber.startsWith("24LC02B")) {
      assert.notEqual(runProjectAnalysis(project).state, "complete");
      const holes = eepromBreadboardPlacement(instance, project);
      assert.deepEqual(holes, ["F2", "F3", "F4", "F5", "E5", "E4", "E3", "E2"]);
      assert.equal(new Set(holes.map(hole => breadboardConnectionGroup(hole))).size, 8);
      assert.equal(breadboard.components[0].instanceId, instance.instanceId);
      const pinHoles = { ...project.breadboard.pinHoles, [instance.instanceId + ":1"]: "E2" };
      assert.equal(eepromBreadboardPlacement(instance, { ...project, breadboard: { ...project.breadboard, pinHoles } }), null);
      assert.match(renderSchematicSymbol(part), /1 A0 NC/);
      const miswired = connectPins(project, instance.instanceId + ":1", instance.instanceId + ":8");
      assert.ok(validateProject(miswired).errors.some(error => error.rule === "EEPROM_NC_CONNECTED"));
    } else {
      assert.notEqual(runProjectAnalysis(project).state, "complete");
      assert.match(breadboard.reconciliationItems[0].reason, /7\.62 mm BB400 center gap.*continuity for all eight pins/);
    }
  }
});

test("Samtec catalogue headers map numbered schematic terminals to educational through-hole pads", async () => {
  const { addComponent, connectPins, createEmptyProject, parseProject, serializeProject } = await import("../js/core.mjs");
  const { projectComponentsForView } = await import("../js/view-projection.mjs");
  const { renderSchematicSymbol } = await import("../js/schematic-symbols.mjs");
  const { schematicPinPoint } = await import("../js/schematic-pin-layout.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  for (const count of [2, 3, 4, 5, 6, 8, 10]) {
    const id = `samtec.tsw-${100 + count}-07-t-s`;
    const row = MANUFACTURER_PART_RECORDS.find(record => record.id === id);
    const part = findNativeSamtecHeader(id);
    const project = parseProject(serializeProject(addComponent(createEmptyProject(), id)));
    const [header] = project.components;
    const { parts, pads } = project.pcbFabrication;
    assert.equal(parts[0].sourceUrl, part.footprint.packageOutline.sourceUrl);
    assert.equal(parts[0].designStatus, "educational-candidate");
    assert.deepEqual(pads.map(({ pin, number }) => [pin, number]), Object.entries(row.footprintPadMap));
    assert.ok(pads.every(pad => pad.drillMm === 1.02 && pad.drillMm > Math.SQRT2 * 0.635));
    assert.deepEqual(pads.map(pad => Number((pad.xMm - pads[0].xMm).toFixed(2))), Array.from({ length: count }, (_, index) => Number((index * 2.54).toFixed(2))));
    for (const pin of part.pins) {
      assert.ok(schematicPinPoint(header, part.pins, pin));
      assert.ok(renderSchematicSymbol(part).includes(`data-symbol-pin="${pin}"`));
    }
    for (const view of ["schematic", "pcb"]) {
      assert.equal(projectComponentsForView(project, view).components[0].instanceId, header.instanceId);
    }
    assert.match(projectComponentsForView(project, "breadboard").reconciliationItems[0].reason, /square-post seating depth/);
    assert.equal(runProjectAnalysis(project).errors[0].code, "CONNECTOR_MODEL_UNAVAILABLE");
    const wired = connectPins(project, header.instanceId + ":1", header.instanceId + ":2");
    assert.equal(wired.pcbFabrication.pads[0].netId, wired.nets[0].id);
    assert.equal(wired.pcbFabrication.pads[1].netId, wired.nets[0].id);
  }
});

test("Native round header pads clear other footprints and PCB keepouts", async () => {
  const { addComponent, createEmptyProject } = await import("../js/core.mjs");
  let project = createEmptyProject();
  project.pcbFabrication = {
    board: { widthMm: 40, heightMm: 34, copperLayers: ["F.Cu"], minimumClearanceMm: 0.2 },
    parts: [], pads: [], routes: [], keepouts: [{ xMm: 4, yMm: 4, widthMm: 2, heightMm: 2 }]
  };
  for (const code of [105, 106, 108, 110]) {
    project = addComponent(project, `samtec.tsw-${code}-07-t-s`);
  }
  const { pads } = project.pcbFabrication;
  assert.equal(pads.length, 29);
  for (const [index, pad] of pads.entries()) {
    assert.ok(Math.abs(pad.xMm - 5) > 2.1 || Math.abs(pad.yMm - 5) > 2.1);
    for (const other of pads.slice(index + 1)) {
      assert.ok(Math.hypot(pad.xMm - other.xMm, pad.yMm - other.yMm) >= 2);
    }
  }
});

test("Native numbered pins run one- and two-address-byte EEPROM transactions", async () => {
  const { readFile } = await import("node:fs/promises");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  const { findNativeEeprom } = await import("../js/native-eeprom-parts.mjs");
  const project = JSON.parse(await readFile(new URL("../examples/060-eeprom-data-logger.adigun.json", import.meta.url)));
  const device = project.components.find(component => component.instanceId === "eeprom");
  device.libraryId = "microchip.24lc02b-i-p";
  const pins = findNativeEeprom(device.libraryId).eepromSignalPins;
  const mapEndpoint = endpoint => endpoint.startsWith("eeprom:") ? "eeprom:" + pins[endpoint.slice(7)] : endpoint;
  for (const net of project.nets) {
    net.endpoints = net.endpoints.map(mapEndpoint);
  }
  for (const wire of project.schematicWires) {
    wire.from = mapEndpoint(wire.from);
    wire.to = mapEndpoint(wire.to);
  }
  delete project.breadboard;
  delete project.pcbFabrication;
  const result = runProjectAnalysis(project);
  assert.equal(result.state, "complete", JSON.stringify(result.validation?.errors) + " " + result.message);
  assert.equal(result.result.readByte, 0x5a);
  assert.ok(result.scopeRecording.samples.length > 0);
  device.value = "24LC02B-I/P";
  const fixture = project.components.find(component => component.instanceId === "transaction");
  fixture.value = fixture.value.replace("0x50", "0x57");
  assert.equal(runProjectAnalysis(project).result?.readByte, 0x5a);
  fixture.value = fixture.value.replace("0x57", "0x58");
  assert.equal(runProjectAnalysis(project).result?.deviceAck, false);

  device.value = "Address 0x51; Memory 0x10=0x00";
  assert.match(runProjectAnalysis(project).message, /address 0x50/);

  const ground = project.nets.find(net => net.endpoints.includes("eeprom:4"));
  const supply = project.nets.find(net => net.endpoints.includes("eeprom:8"));
  ground.endpoints.push("eeprom:1", "eeprom:2");
  supply.endpoints.push("eeprom:3");
  fixture.value = "Address 0x54; Register 0xabc; Data 0x5A; Baud 100000; Cycle write-read; ACK yes";
  for (const id of ["microchip.24lc32a-i-p", "microchip.24lc64-i-p", "microchip.24fc256-i-p"]) {
    device.libraryId = id;
    device.value = "Address 0x50; Memory 0xabc=0x11";
    const wide = runProjectAnalysis(project);
    assert.equal(wide.state, "complete", wide.message);
    assert.equal(wide.result.readByte, 0x5a);
    assert.equal(wide.result.selectedAddress, 0x54);
    assert.equal(wide.scopeRecording.samples.length, result.scopeRecording.samples.length + 36);
    const { preferredNet, samples } = wide.scopeRecording;
    const highAddressBits = Array.from({ length: 8 }, (_, bit) => samples[21 + bit * 2].nodeVoltages[preferredNet]);
    assert.deepEqual(highAddressBits, [0, 0, 0, 0, 1, 0, 1, 0]);
  }
  ground.endpoints = ground.endpoints.filter(endpoint => endpoint !== "eeprom:7");
  supply.endpoints.push("eeprom:7");
  project.schematicWires = project.schematicWires.filter(wire => wire.to !== "eeprom:7" && wire.from !== "eeprom:7");
  const protectedWrite = runProjectAnalysis(project);
  assert.equal(protectedWrite.result?.writeAcknowledged, true);
  assert.equal(protectedWrite.result?.writeProtected, true);
  assert.equal(protectedWrite.result?.readByte, 0x11);
  assert.equal(protectedWrite.result?.hostWriteWaitSeconds, undefined);
  fixture.value = fixture.value.replace("0xabc", "0x8000");
  assert.match(runProjectAnalysis(project).message, /0 to 32767/);
  supply.endpoints = supply.endpoints.filter(endpoint => endpoint !== "eeprom:3");
  assert.match(runProjectAnalysis(project).message, /Tie the EEPROM address pins/);
});

test("SMBJ catalogue parts preserve polarity, source-backed pads and unsupported-view diagnostics", async () => {
  const { readFile } = await import("node:fs/promises");
  const { addComponent, createEmptyProject, parseProject, serializeProject } = await import("../js/core.mjs");
  const { findNativeSmbj } = await import("../js/native-smbj.mjs");
  const { renderSchematicSymbol } = await import("../js/schematic-symbols.mjs");
  const { schematicPinPoint } = await import("../js/schematic-pin-layout.mjs");
  const { projectComponentsForView } = await import("../js/view-projection.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  const records = MANUFACTURER_PART_RECORDS.filter(row => row.id.startsWith("littelfuse.smbj"));
  assert.equal(records.length, 102);
  for (const row of records) {
    const part = findNativeSmbj(row.id);
    const asset = JSON.parse(await readFile(new URL("../" + row.footprintEvidence.assetPath, import.meta.url)));
    assert.deepEqual(part.footprint, asset);
    const project = parseProject(serializeProject(addComponent(createEmptyProject(), row.id)));
    const [instance] = project.components;
    const { parts, pads } = project.pcbFabrication;
    assert.equal(parts[0].designStatus, "educational-candidate");
    assert.deepEqual(pads.map(pad => [pad.pin, pad.number]), Object.entries(row.footprintPadMap));
    assert.equal(Number((pads[1].xMm - pads[0].xMm).toFixed(2)), 4.9);
    const left = part.bidirectional ? "1" : "2";
    assert.equal(schematicPinPoint(instance, part.pins, left).side, "left");
    assert.ok(renderSchematicSymbol(part).includes('data-symbol-pin="' + left + '" d="M4'));
    assert.match(projectComponentsForView(project, "breadboard").reconciliationItems[0].reason, /DO-214AA breakout/);
    assert.ok(runProjectAnalysis(project).errors.some(error => error.code === "TVS_MODEL_UNAVAILABLE"));
  }
});

test("Native Coilcraft XGL order codes preserve pin identities and sourced copper in Studio", async () => {
  const { createEmptyProject, addComponent, serializeProject, parseProject, findLibraryPart } = await import("../js/core.mjs");
  const { projectComponentsForView } = await import("../js/view-projection.mjs");
  const { renderSchematicSymbol } = await import("../js/schematic-symbols.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  const { readFile } = await import("node:fs/promises");
  const rows = MANUFACTURER_PART_RECORDS.filter(row => /^XGL(?:40[23]0|50[35]0|60[236]0|7015|7030|1060|1010|1313|3014|3020|3512|3515|3520|3530|4012|4015) surface mount$/.test(row.package));
  assert.equal(rows.length, 293);
  for (const row of rows) {
    const project = parseProject(serializeProject(addComponent(createEmptyProject(), row.id)));
    const [instance] = project.components;
    const asset = JSON.parse(await readFile(new URL("../" + row.footprintEvidence.assetPath, import.meta.url)));
    assert.deepEqual(findLibraryPart(row.id).footprint.packageOutline, asset.packageOutline);
    assert.equal(project.pcbFabrication.parts[0].manufacturerPartNumber, row.manufacturerPartNumber);
    assert.deepEqual(project.pcbFabrication.pads.map(pad => [pad.pin, pad.number]), Object.entries(row.footprintPadMap));
    const [originX, originY] = asset.packageOutline.widthMm >= 10 ? [10, 15] : [5, 5];
    for (const [index, pad] of project.pcbFabrication.pads.entries()) {
      assert.deepEqual([pad.xMm, pad.yMm, pad.widthMm, pad.heightMm],
        [originX + asset.pads[index].xMm, originY + asset.pads[index].yMm, asset.padPattern.widthMm, asset.padPattern.heightMm]);
    }
    for (const view of ["schematic", "pcb"]) {
      assert.equal(projectComponentsForView(project, view).components[0].instanceId, instance.instanceId);
    }
    assert.match(renderSchematicSymbol(findLibraryPart(row.id)), /<svg/);
    assert.match(projectComponentsForView(project, "breadboard").reconciliationItems[0].reason, /XGL\d{4}.*breadboard holes/);
    assert.ok(runProjectAnalysis(project).errors.some(error => error.code === "INDUCTOR_MODEL_UNAVAILABLE"));
  }
});

test("TI HVD308x places sourced pads and preserves the NS mapping gap", async () => {
  const { readFile } = await import("node:fs/promises");
  const { addComponent, connectPins, createEmptyProject, parseProject, serializeProject, validateProject } = await import("../js/core.mjs");
  const { findNativeHvd308x } = await import("../js/native-hvd308x.mjs");
  const { renderSchematicSymbol } = await import("../js/schematic-symbols.mjs");
  const { projectComponentsForView } = await import("../js/view-projection.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  const rows = MANUFACTURER_PART_RECORDS.filter(row => row.evidenceNote === "library/evidence/ti.hvd308x-rs485.md");
  assert.equal(rows.length, 11);
  for (const row of rows) {
    const part = findNativeHvd308x(row.id);
    const project = parseProject(serializeProject(addComponent(createEmptyProject(), row.id)));
    const [instance] = project.components;
    const symbol = renderSchematicSymbol(part);
    assert.deepEqual([...symbol.matchAll(/data-symbol-pin="(\d+)"/g)].map(match => match[1]), Object.keys(row.symbolPinMap));
    assert.equal(projectComponentsForView(project, "schematic").components[0].instanceId, instance.instanceId);
    assert.equal(projectComponentsForView(project, "breadboard").reconciliationItems[0].instanceId, instance.instanceId);
    assert.ok(runProjectAnalysis(project).errors.some(error => error.code === "RS485_MODEL_UNAVAILABLE"));
    if (row.footprintAsset) {
      const asset = JSON.parse(await readFile(new URL("../" + row.footprintEvidence.assetPath, import.meta.url)));
      const { parts, pads } = project.pcbFabrication;
      assert.equal(parts[0].designStatus, "educational-candidate");
      assert.deepEqual(pads.map(pad => [pad.pin, pad.number]), Object.entries(row.footprintPadMap));
      for (const [index, pad] of pads.entries()) {
        assert.equal(pad.xMm, 5 + asset.pads[index].xMm);
        assert.equal(pad.yMm, 5 + asset.pads[index].yMm);
      }
      assert.equal(projectComponentsForView(project, "pcb").components[0].instanceId, instance.instanceId);
    } else {
      assert.equal(row.footprintPadMap, undefined);
      assert.equal(project.pcbFabrication?.parts?.length ?? 0, 0);
      assert.match(projectComponentsForView(project, "pcb").reconciliationItems[0].reason, /TI NS 14-pin/);
      const wired = connectPins(project, instance.instanceId + ":11", instance.instanceId + ":2");
      assert.ok(validateProject(wired).errors.some(error => error.rule === "RS485_NC_CONNECTED"));
    }
  }
});

test("PCB export blocks a routed board that omits a physical native catalogue part", async () => {
  const { addComponent, connectPins, createEmptyProject } = await import("../js/core.mjs");
  const { createPcbRoute } = await import("../js/pcb-routing.mjs");
  const { exportPcbFabrication } = await import("../js/pcb-export.mjs");
  const project = addComponent(createEmptyProject(), "samtec.tsw-102-07-t-s");
  const [{ instanceId }] = project.components;
  const startPad = instanceId + ":1";
  const endPad = instanceId + ":2";
  const routed = createPcbRoute(connectPins(project, startPad, endPad), { startPad, endPad });
  assert.equal(exportPcbFabrication(routed.project).status, "passed");
  const incomplete = exportPcbFabrication(addComponent(routed.project, "ti.sn65hvd3088ensr"));
  assert.equal(incomplete.status, "blocked");
  assert.deepEqual(incomplete.files, {});
  assert.match(incomplete.drc.errors.join("\n"), /SN65HVD3088ENSR.*TI NS 14-pin land pattern/);
});

test("B3F native placement preserves candidate pads and catches split contact nets", async () => {
  const { readFile } = await import("node:fs/promises");
  const { addComponent, connectPins, createEmptyProject, validateProject } = await import("../js/core.mjs");
  const { projectComponentsForView } = await import("../js/view-projection.mjs");
  const { renderSchematicSymbol } = await import("../js/schematic-symbols.mjs");
  const { findNativeB3f } = await import("../js/native-b3f.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  const records = MANUFACTURER_PART_RECORDS.filter(row => row.evidenceNote === "library/evidence/omron.b3f-switches.md");
  assert.equal(records.length, 20);
  for (const row of records) {
    const project = addComponent(createEmptyProject(), row.id);
    const [part] = project.components;
    const asset = JSON.parse(await readFile(new URL("../" + row.footprintEvidence.assetPath, import.meta.url)));
    const pads = project.pcbFabrication.pads;
    assert.deepEqual(pads.map(pad => [pad.number, pad.xMm, pad.yMm, pad.drillMm]), asset.pads.map(pad => [pad.number, 5 + pad.xMm, 5 + pad.yMm, 1]));
    assert.deepEqual([...renderSchematicSymbol(findNativeB3f(row.id)).matchAll(/data-symbol-pin="(\d)"/g)].map(match => match[1]), ["1", "2", "3", "4"]);
    assert.match(projectComponentsForView(project, "breadboard").reconciliationItems[0].reason, /B3F adapter/);
    assert.ok(runProjectAnalysis(project).errors.some(error => error.code === "B3F_FIXTURE_WIRING"));
    const pin = number => part.instanceId + ":" + number;
    const wired = connectPins(connectPins(project, pin(1), pin(2)), pin(3), pin(4));
    assert.equal(validateProject(wired).errors.some(error => error.rule === "SWITCH_FIXED_CONTACT_NET"), false);
    const conflicting = connectPins(connectPins(project, pin(1), pin(3)), pin(2), pin(4));
    assert.equal(validateProject(conflicting).errors.filter(error => error.rule === "SWITCH_FIXED_CONTACT_NET").length, 2);
  }
});

test("B3F PCB export rejects routed nets split across permanent contacts", async () => {
  const { addComponent, connectPins, createEmptyProject } = await import("../js/core.mjs");
  const { createPcbRoute } = await import("../js/pcb-routing.mjs");
  const { exportPcbFabrication } = await import("../js/pcb-export.mjs");
  const fixture = addComponent(createEmptyProject(), "omron.b3f-1000");
  const [{ instanceId }] = fixture.components;
  const routePairs = pairs => {
    let project = fixture;
    for (const [a, b] of pairs) {
      const startPad = instanceId + ":" + a;
      const endPad = instanceId + ":" + b;
      const routed = createPcbRoute(connectPins(project, startPad, endPad), { startPad, endPad });
      assert.equal(routed.status, "complete");
      project = routed.project;
    }
    return exportPcbFabrication(project);
  };
  assert.equal(routePairs([[1, 2], [3, 4]]).status, "passed");
  const split = routePairs([[1, 3], [2, 4]]);
  assert.equal(split.status, "blocked");
  assert.deepEqual(split.files, {});
  assert.equal(split.drc.errors.filter(error => error.includes("permanently connected")).length, 2);
});

test("B3F settled DC fixture computes both states and rejects unsupported loads", async () => {
  const { addComponent, connectPins, createEmptyProject, updateComponent } = await import("../js/core.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  for (const [code, minimum] of [["1002", 0.001], ["1002-g", 0.0001]]) {
    let project = createEmptyProject();
    for (const id of ["power.dc-source", "passive.resistor", "omron.b3f-" + code, "ground.signal"]) {
      project = addComponent(project, id);
    }
    const [source, load, tactile, ground] = project.components.map(part => part.instanceId);
    project = updateComponent(project, source, { value: "3 V" });
    project = updateComponent(project, load, { value: (3 / minimum - 0.1) + " Ω" });
    for (const [a, b] of [[source + ":+", tactile + ":2"], [tactile + ":4", load + ":1"],
      [load + ":2", source + ":-"], [source + ":-", ground + ":0"]]) {
      project = connectPins(project, a, b);
    }
    const result = runProjectAnalysis(project);
    assert.equal(result.state, "complete", result.message);
    assert.equal(result.result.releasedCurrentA, 0);
    assert.ok(Math.abs(result.result.pressedCurrentA - minimum) < 1e-12);
    assert.ok(Math.abs(result.result.pressedContactDropV - minimum * 0.1) < 1e-12);
    assert.equal(result.scopeRecording, undefined);
    const scope = result.scopeDcRecording;
    assert.match(scope.model, /pressed-state/);
    assert.ok(Math.abs(scope.nodes[scope.preferredNet] - (3 - minimum * 0.1)) < 1e-12);
    for (const value of ["10 Ω", "1 MΩ", "invalid"]) {
      const invalid = runProjectAnalysis(updateComponent(project, load, { value }));
      assert.equal(invalid.errors[0].code, "B3F_FIXTURE_LOAD_LIMIT");
    }
  }
});

test("Kingbright display placement preserves pin polarity and rejects split common nets", async () => {
  const { readFile } = await import("node:fs/promises");
  const { addComponent, connectPins, createEmptyProject, parseProject, serializeProject, validateProject } = await import("../js/core.mjs");
  const { renderSchematicSymbol } = await import("../js/schematic-symbols.mjs");
  const { findNativeKingbrightDisplay } = await import("../js/native-kingbright-display.mjs");
  const { projectComponentsForView } = await import("../js/view-projection.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  const { createPcbRoute } = await import("../js/pcb-routing.mjs");
  const { exportPcbFabrication } = await import("../js/pcb-export.mjs");
  const records = MANUFACTURER_PART_RECORDS.filter(row => row.evidenceNote === "library/evidence/kingbright.sa-sc56-11.md");
  assert.equal(records.length, 8);
  for (const row of records) {
    const project = parseProject(serializeProject(addComponent(createEmptyProject(), row.id)));
    const [instance] = project.components;
    const part = findNativeKingbrightDisplay(row.id);
    const symbol = renderSchematicSymbol(part);
    assert.match(symbol, row.manufacturerPartNumber.startsWith("SA") ? /common anode/ : /common cathode/);
    assert.deepEqual([...symbol.matchAll(/data-symbol-pin="(\d+)"/g)].map(match => Number(match[1])).sort((a,b)=>a-b), [1,2,3,4,5,6,7,8,9,10]);
    const asset = JSON.parse(await readFile(new URL("../" + row.footprintEvidence.assetPath, import.meta.url)));
    assert.deepEqual(project.pcbFabrication.pads.map(pad => [pad.pin, pad.xMm, pad.yMm, pad.drillMm]),
      asset.pads.map(pad => [pad.number, 10 + pad.xMm, 10 + pad.yMm, 1]));
    assert.equal(projectComponentsForView(project, "pcb").components[0].instanceId, instance.instanceId);
    assert.match(projectComponentsForView(project, "breadboard").reconciliationItems[0].reason, /15\.24 mm row spacing/);
    assert.ok(runProjectAnalysis(project).errors.some(error => error.code === "DISPLAY_FIXTURE_WIRING"));
    let split = project;
    for (const [a, b] of [[3, 2], [8, 9]]) {
      const startPad = instance.instanceId + ":" + a;
      const endPad = instance.instanceId + ":" + b;
      const route = createPcbRoute(connectPins(split, startPad, endPad), { startPad, endPad });
      assert.equal(route.status, "complete");
      split = route.project;
    }
    assert.ok(validateProject(split).errors.some(error => error.rule === "DISPLAY_COMMON_NET"));
    const exported = exportPcbFabrication(split);
    assert.equal(exported.status, "blocked");
    assert.match(exported.drc.errors.join(" "), /pins 3 and 8 are permanently connected/);
  }
});

test("Kingbright display bodies fit the default PCB and older overlaps fail export", async () => {
  const { addComponent, createEmptyProject } = await import("../js/core.mjs");
  const { validatePcbFabrication } = await import("../js/pcb-export.mjs");
  let project = addComponent(createEmptyProject(), "kingbright.sa56-11ewa");
  project = addComponent(project, "kingbright.sc56-11ewa");
  const [first, second] = project.components;
  const firstCommon = project.pcbFabrication.pads.find(p => p.instanceId === first.instanceId && p.pin === "3");
  const secondCommon = project.pcbFabrication.pads.find(p => p.instanceId === second.instanceId && p.pin === "3");
  assert.ok(secondCommon.xMm - firstCommon.xMm >= 12.7);
  assert.ok(!validatePcbFabrication(project).errors.some(error => /body|bodies/.test(error)));
  const overlapOffset = firstCommon.xMm - secondCommon.xMm;
  for (const pad of project.pcbFabrication.pads.filter(p => p.instanceId === second.instanceId)) {
    pad.xMm += overlapOffset;
    pad.yMm += 2;
  }
  assert.match(validatePcbFabrication(project).errors.join(" "), /bodies overlap/);
});

test("Kingbright DC fixture checks polarity and the datasheet point for all variants", async () => {
  const { addComponent, connectPins, createEmptyProject, updateComponent } = await import("../js/core.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  for (const [suffix, resistance, vf] of [["ewa", 310, 1.9], ["srwa", 320, 1.8], ["gwa", 300, 2], ["ywa", 305, 1.95]]) {
    for (const prefix of ["sa", "sc"]) {
      let project = createEmptyProject();
      for (const id of ["power.dc-source", "passive.resistor", "kingbright." + prefix + "56-11" + suffix, "ground.signal"]) {
        project = addComponent(project, id);
      }
      const [source, load, display, ground] = project.components.map(component => component.instanceId);
      project = updateComponent(project, source, { value: "5 V" });
      project = updateComponent(project, load, { value: resistance + " Ω" });
      const anode = prefix === "sa" ? "3" : "7";
      const cathode = prefix === "sa" ? "7" : "8";
      const wire = (a, k) => [[source + ":+", load + ":1"], [load + ":2", display + ":" + a],
        [display + ":" + k, source + ":-"], [source + ":-", ground + ":0"]]
        .reduce((fixture, [from, to]) => connectPins(fixture, from, to), project);
      const correct = wire(anode, cathode);
      const result = runProjectAnalysis(correct);
      assert.equal(result.state, "complete", result.message);
      assert.equal(result.result.segment, "A");
      assert.equal(result.result.forwardVoltageV, vf);
      assert.ok(Math.abs(result.result.currentA - 0.01) < 1e-12);
      assert.equal(result.scopeDcRecording.nodes[result.scopeDcRecording.preferredNet], vf);
      assert.equal(runProjectAnalysis(wire(cathode, anode)).errors[0].code, "DISPLAY_FIXTURE_POLARITY");
      assert.equal(runProjectAnalysis(updateComponent(correct, load, { value: "10 Ω" })).errors[0].code, "DISPLAY_FIXTURE_TEST_POINT");
    }
  }
});

test("ST D²PAK triacs preserve the same instance and tab mapping across Studio views", async () => {
  const { addComponent, createEmptyProject, parseProject, serializeProject } = await import("../js/core.mjs");
  const { findNativeStTriac } = await import("../js/native-st-triac.mjs");
  const { projectComponentsForView } = await import("../js/view-projection.mjs");
  const { renderSchematicSymbol } = await import("../js/schematic-symbols.mjs");
  const { schematicPinPoint } = await import("../js/schematic-pin-layout.mjs");
  const { schematicObstacle, schematicObstaclesOverlap } = await import("../js/schematic-routing.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  const rows = MANUFACTURER_PART_RECORDS.filter(row => row.datasheet?.url.endsWith("/btb16.pdf") && row.package === "D²PAK");
  assert.equal(rows.length, 6);
  const pair = addComponent(addComponent(createEmptyProject(), rows[0].id), rows[1].id);
  const [first, second] = pair.components.map(schematicObstacle);
  assert.equal(schematicObstaclesOverlap(first, second, 16), false);
  for (const row of rows) {
    const part = findNativeStTriac(row.id);
    const project = parseProject(serializeProject(addComponent(createEmptyProject(), row.id)));
    const [instance] = project.components;
    for (const view of ["schematic", "pcb"]) {
      assert.equal(projectComponentsForView(project, view).components[0].instanceId, instance.instanceId);
    }
    const [item] = projectComponentsForView(project, "breadboard").reconciliationItems;
    assert.equal(item.instanceId, instance.instanceId);
    assert.match(item.reason, /D²PAK breakout/);
    assert.deepEqual(project.pcbFabrication.pads.map(pad => [pad.pin, pad.number]), Object.entries(row.footprintPadMap));
    assert.equal(project.pcbFabrication.pads.find(pad => pad.pin === "2").widthMm, 8.9);
    assert.equal(schematicPinPoint(instance, part.pins, "2").side, "top");
    assert.deepEqual([...renderSchematicSymbol(part).matchAll(/data-symbol-pin="(\d+)"/g)].map(match => match[1]), part.pins);
    assert.ok(runProjectAnalysis(project).errors.some(error => error.code === "TRIAC_MODEL_UNAVAILABLE"));
  }
});

test("ST D²PAK regulators preserve native terminal and output tab identities", async () => {
  const { addComponent, connectPins, createEmptyProject, findLibraryPart, parseProject, serializeProject } = await import("../js/core.mjs");
  const { projectComponentsForView } = await import("../js/view-projection.mjs");
  const { renderSchematicSymbol } = await import("../js/schematic-symbols.mjs");
  const { schematicPinPoint } = await import("../js/schematic-pin-layout.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  for (const id of ["st.lm217d2t-tr", "st.lm317d2t-tr"]) {
    const part = findLibraryPart(id);
    const project = parseProject(serializeProject(addComponent(createEmptyProject(), id)));
    const [instance] = project.components;
    for (const view of ["schematic", "pcb"]) {
      assert.equal(projectComponentsForView(project, view).components[0].instanceId, instance.instanceId);
    }
    const [issue] = projectComponentsForView(project, "breadboard").reconciliationItems;
    assert.equal(issue.instanceId, instance.instanceId);
    assert.match(issue.reason, /verified adjust, output tab and input/);
    assert.deepEqual([...renderSchematicSymbol(part).matchAll(/data-symbol-pin="(\d+)"/g)].map(match => match[1]), part.pins);
    assert.equal(schematicPinPoint(instance, part.pins, "2").side, "right");

    const loaded = addComponent(project, "passive.resistor");
    const wired = connectPins(loaded, instance.instanceId + ":2", loaded.components[1].instanceId + ":1");
    const [adjust, output, input] = wired.pcbFabrication.pads;
    assert.deepEqual([adjust, output, input].map(pad => [pad.pin, pad.number, pad.widthMm]), [
      ["1", "1", 1.6], ["2", "2", 12.2], ["3", "3", 1.6]
    ]);
    assert.equal(output.netId, wired.nets[0].id);
    assert.equal(adjust.netId, "NC");
    assert.equal(input.netId, "NC");
    assert.ok(runProjectAnalysis(project).errors.some(error => error.code === "REGULATOR_FIXTURE_WIRING"));
  }
});

test("ST regulators run the bounded DS0433 DC divider fixture", async () => {
  const { addComponent, connectPins, createEmptyProject } = await import("../js/core.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  const fixtures = [
    ["st.lm217d2t-tr", "2"], ["st.lm317d2t-tr", "2"],
    ["st.lm317s-tr", "2"], ["st.lm317s-tr", "4"],
    ["st.lm317bs-tr", "2"], ["st.lm317bs-tr", "4"],
    ...["st.lm217t", "st.lm217t-dg", "st.lm317t", "st.lm317t-dg", "st.lm317bt", "st.lm317p"]
      .map(id => [id, "2"])
  ];
  for (const [id, outputPin] of fixtures) {
    let project = createEmptyProject();
    for (const part of [id, "power.dc-source", "ground.signal", "passive.resistor", "passive.resistor"]) {
      project = addComponent(project, part);
    }
    const [regulator, source, ground, upper, lower] = project.components;
    source.value = "12 V";
    upper.value = "100 Ω";
    lower.value = "300 Ω";
    const pin = (component, name) => component.instanceId + ":" + name;
    for (const [a,b] of [
      [pin(source,"+"),pin(regulator,"3")], [pin(source,"-"),pin(ground,"0")],
      [pin(regulator,outputPin),pin(upper,"1")], [pin(upper,"2"),pin(regulator,"1")],
      [pin(regulator,"1"),pin(lower,"1")], [pin(lower,"2"),pin(ground,"0")]
    ]) project = connectPins(project,a,b);
    const analysis = runProjectAnalysis(project);
    assert.equal(analysis.state,"complete",analysis.message);
    assert.equal(analysis.result.referenceVoltageV,1.25);
    assert.ok(Math.abs(analysis.result.outputVoltageV-5.015)<1e-9);
    assert.equal(analysis.result.outputCurrentA,.0125);
    const {nodes,preferredNet} = analysis.scopeDcRecording;
    assert.equal(nodes[preferredNet],analysis.result.outputVoltageV);
    if (id.includes("s-tr")) {
      const otherOutputPin = outputPin === "2" ? "4" : "2";
      const tied = connectPins(project, pin(regulator, outputPin), pin(regulator, otherOutputPin));
      assert.equal(runProjectAnalysis(tied).result.outputVoltageV, analysis.result.outputVoltageV);
      const split = connectPins(project, pin(regulator, otherOutputPin), pin(ground, "0"));
      const blocked = runProjectAnalysis(split);
      assert.ok(blocked.errors.some(error => error.code === "REGULATOR_OUTPUT_TAB_NET"));
      assert.equal(blocked.scopeDcRecording, undefined);
    }
    project.components.find(item => item.instanceId===source.instanceId).value = "6 V";
    assert.equal(runProjectAnalysis(project).errors[0].code,"REGULATOR_FIXTURE_RANGE");
  }
});

test("ST through-hole regulators expose a schematic and diagnose missing physical mappings", async () => {
  const { addComponent, createEmptyProject, findLibraryPart } = await import("../js/core.mjs");
  const { projectComponentsForView } = await import("../js/view-projection.mjs");
  const { validatePcbFabrication } = await import("../js/pcb-export.mjs");
  const rows = MANUFACTURER_PART_RECORDS.filter(row => row.datasheet?.url.endsWith("/lm317.pdf") && row.package.startsWith("TO-220"));
  assert.equal(rows.length, 6);
  for (const row of rows) {
    const project = addComponent(createEmptyProject(), row.id);
    const [instance] = project.components;
    assert.deepEqual(findLibraryPart(row.id).pins, ["1", "2", "3"]);
    assert.equal(projectComponentsForView(project, "schematic").components[0].instanceId, instance.instanceId);
    for (const [view, reason] of [["breadboard", /lead fit/], ["pcb", /drill and copper land/]]) {
      const [issue] = projectComponentsForView(project, view).reconciliationItems;
      assert.equal(issue.instanceId, instance.instanceId);
      assert.match(issue.reason, reason);
    }
    assert.equal(project.pcbFabrication?.parts?.length ?? 0, 0);
    project.pcbFabrication = {
      board: { widthMm: 40, heightMm: 24, copperLayers: ["F.Cu"], minimumClearanceMm: 0.2 },
      parts: [{ instanceId: instance.instanceId, footprint: row.package, technology: "through-hole" }],
      pads: [], routes: []
    };
    assert.match(validatePcbFabrication(project).errors.join("\n"), /Qualify drill and copper land/);
  }
});

test("ST SOT-223 regulators map their output lead and tab and reject split nets", async () => {
  const { addComponent, connectPins, createEmptyProject, findLibraryPart, validateProject } = await import("../js/core.mjs");
  const { renderSchematicSymbol } = await import("../js/schematic-symbols.mjs");
  const { projectComponentsForView } = await import("../js/view-projection.mjs");
  const { exportPcbFabrication } = await import("../js/pcb-export.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  for (const id of ["st.lm317s-tr", "st.lm317bs-tr"]) {
    const project = addComponent(createEmptyProject(), id);
    const [instance] = project.components;
    const part = findLibraryPart(id);
    assert.match(renderSchematicSymbol(part), /data-symbol-pin="4"/);
    assert.deepEqual(project.pcbFabrication.pads.map(pad => [pad.pin, pad.number, pad.widthMm]), [
      ["1", "1", 1.2], ["2", "2", 1.2], ["3", "3", 1.2], ["4", "4", 3.3]
    ]);
    for (const view of ["schematic", "pcb"]) {
      assert.equal(projectComponentsForView(project, view).components[0].instanceId, instance.instanceId);
    }
    assert.match(projectComponentsForView(project, "breadboard").reconciliationItems[0].reason, /SOT-223 breakout/);
    assert.ok(runProjectAnalysis(project).errors.some(error => error.code === "REGULATOR_FIXTURE_WIRING"));
    const first = connectPins(project, instance.instanceId + ":2", instance.instanceId + ":1");
    const split = connectPins(first, instance.instanceId + ":4", instance.instanceId + ":3");
    assert.ok(validateProject(split).errors.some(error => error.rule === "REGULATOR_OUTPUT_TAB_NET"));
    assert.match(exportPcbFabrication(split).drc.errors.join("\n"), /pins 2 and 4 are permanently connected/);
  }
});

test("ST SO-8 regulators preserve all lands and diagnose no-connects and split outputs", async () => {
  const { addComponent, connectPins, createEmptyProject, findLibraryPart, validateProject } = await import("../js/core.mjs");
  const { renderSchematicSymbol } = await import("../js/schematic-symbols.mjs");
  const { projectComponentsForView } = await import("../js/view-projection.mjs");
  const { validatePcbFabrication } = await import("../js/pcb-export.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  for (const id of ["st.lm217ld13tr", "st.lm317ld13tr"]) {
    const project = addComponent(createEmptyProject(), id);
    const [{ instanceId }] = project.components;
    const part = findLibraryPart(id);
    const pin = number => instanceId + ":" + number;
    assert.deepEqual(project.pcbFabrication.pads.map(pad => pad.number), part.pins);
    assert.deepEqual([...renderSchematicSymbol(part).matchAll(/data-symbol-pin="(\d+)"/g)].map(match => match[1]), part.pins);
    for (const view of ["schematic", "pcb"]) {
      assert.equal(projectComponentsForView(project, view).components[0].instanceId, instanceId);
    }
    assert.match(projectComponentsForView(project, "breadboard").reconciliationItems[0].reason, /SO-8 breakout/);
    assert.ok(runProjectAnalysis(project).errors.some(error => error.code === "REGULATOR_FIXTURE_WIRING"));
    const noConnect = connectPins(project, pin("5"), pin("1"));
    assert.ok(validateProject(noConnect).errors.some(error => error.rule === "REGULATOR_NC_CONNECTED"));
    assert.match(validatePcbFabrication(noConnect).errors.join("\n"), /pin 5 is no-connect/);
    const split = connectPins(connectPins(project, pin("3"), pin("1")), pin("6"), pin("4"));
    assert.ok(validateProject(split).errors.some(error => error.rule === "REGULATOR_OUTPUT_NET"));
    assert.match(validatePcbFabrication(split).errors.join("\n"), /pins 3 and 6 are permanently connected/);
  }
});

test("ST low-current divider analysis uses each package's terminal identities", async () => {
  const { addComponent, connectPins, createEmptyProject } = await import("../js/core.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  const so8Ids = ["st.lm217ld13tr", "st.lm317ld13tr"];
  const to92Ids = ["st.lm217lz-tr", "st.lm317lz", "st.lm317lz-ap", "st.lm317lz-tr"];
  for (const id of [...so8Ids, ...to92Ids]) {
    const so8 = so8Ids.includes(id);
    const input = so8 ? "1" : "2";
    const adjust = so8 ? "4" : "1";
    for (const outputPin of so8 ? ["2", "3", "6", "7"] : ["3"]) {
      let project = createEmptyProject();
      for (const part of [id, "power.dc-source", "ground.signal", "passive.resistor", "passive.resistor"]) {
        project = addComponent(project, part);
      }
      const [regulator, source, ground, upper, lower] = project.components;
      source.value = "12 V";
      upper.value = "100 Ω";
      lower.value = "300 Ω";
      const pin = (part, number) => part.instanceId + ":" + number;
      for (const [a, b] of [
        [pin(source, "+"), pin(regulator, input)], [pin(source, "-"), pin(ground, "0")],
        [pin(regulator, outputPin), pin(upper, "1")], [pin(upper, "2"), pin(regulator, adjust)],
        [pin(regulator, adjust), pin(lower, "1")], [pin(lower, "2"), pin(ground, "0")]
      ]) project = connectPins(project, a, b);
      const analysis = runProjectAnalysis(project);
      assert.equal(analysis.state, "complete", analysis.message);
      assert.match(analysis.message, /DocID2168/);
      assert.ok(Math.abs(analysis.result.outputVoltageV - 5.015) < 1e-9);
      assert.equal(analysis.scopeDcRecording.nodes[analysis.scopeDcRecording.preferredNet], analysis.result.outputVoltageV);
      if (so8) {
        const bad = connectPins(project, pin(regulator, "8"), pin(ground, "0"));
        const rejected = runProjectAnalysis(bad);
        assert.ok(rejected.errors.some(error => error.code === "REGULATOR_NC_CONNECTED"));
        assert.equal(rejected.scopeDcRecording, undefined);
      }
    }
  }
});

test("ST TO-92 regulators preserve schematic identity and show the physical mapping gaps", async () => {
  const { addComponent, createEmptyProject, findLibraryPart } = await import("../js/core.mjs");
  const { projectComponentsForView } = await import("../js/view-projection.mjs");
  for (const id of ["st.lm217lz-tr", "st.lm317lz", "st.lm317lz-ap", "st.lm317lz-tr"]) {
    const project = addComponent(createEmptyProject(), id);
    const [{ instanceId }] = project.components;
    assert.deepEqual(findLibraryPart(id).pinLabels, { "1": "ADJ", "2": "IN", "3": "OUT" });
    assert.equal(projectComponentsForView(project, "schematic").components[0].instanceId, instanceId);
    for (const view of ["breadboard", "pcb"]) {
      const [issue] = projectComponentsForView(project, view).reconciliationItems;
      assert.equal(issue.instanceId, instanceId);
      assert.match(issue.reason, /exact TO-92 lead form/);
    }
    assert.equal(project.pcbFabrication?.pads?.length ?? 0, 0);
  }
});

test("ST L78 surface-mount variants preserve the sourced ground tab across native views and export", async () => {
  const { readFile } = await import("node:fs/promises");
  const { addComponent, connectPins, createEmptyProject, findLibraryPart } = await import("../js/core.mjs");
  const { projectComponentsForView } = await import("../js/view-projection.mjs");
  const { renderSchematicSymbol } = await import("../js/schematic-symbols.mjs");
  const { exportPcbFabrication } = await import("../js/pcb-export.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  const rows = MANUFACTURER_PART_RECORDS.filter(row => row.datasheet?.url.endsWith("/l78.pdf") && row.footprintAsset);
  assert.equal(rows.length, 17);
  for (const row of rows) {
    const part = findLibraryPart(row.id);
    const asset = JSON.parse(await readFile(new URL("../" + row.footprintEvidence.assetPath, import.meta.url), "utf8"));
    assert.deepEqual(part.footprint, asset);
    let project = createEmptyProject();
    project.pcbFabrication = {
      board: { widthMm: 60, heightMm: 40, copperLayers: ["F.Cu"], minimumClearanceMm: 0.2 },
      parts: [], pads: [], routes: []
    };
    project = addComponent(addComponent(project, row.id), row.id);
    const [first, second] = project.components;
    assert.match(renderSchematicSymbol(part), /data-symbol-pin="2".*GND/);
    for (const view of ["schematic", "pcb"]) {
      assert.equal(projectComponentsForView(project, view).components[0].instanceId, first.instanceId);
    }
    assert.match(projectComponentsForView(project, "breadboard").reconciliationItems[0].reason, /ground tab/);
    const expectedCode = "L7805_FIXTURE_WIRING";
    assert.ok(runProjectAnalysis(project).errors.some(error => error.code === expectedCode));
    project = connectPins(project, first.instanceId + ":2", second.instanceId + ":2");
    const [{ id: netId }] = project.nets;
    const tabs = project.pcbFabrication.pads.filter(pad => pad.netId === netId);
    assert.deepEqual(tabs.map(pad => pad.number), ["2", "2"]);
    project.pcbFabrication.routes.push({ netId, layer: "F.Cu", widthMm: 0.25,
      pointsMm: tabs.map(pad => [pad.xMm, pad.yMm]) });
    const exported = exportPcbFabrication(project);
    assert.equal(exported.status, "passed", exported.drc.errors.join("\n"));
    const { widthMm, heightMm } = asset.pads[1];
    assert.ok(exported.files["board-F_Cu.gbr"].includes("R," + widthMm + "X" + heightMm));
    tabs[0].widthMm -= 0.2;
    assert.match(exportPcbFabrication(project).drc.errors.join("\n"), /including GND on the tab/);
  }
});

test("ST L78 variants run the DS0422 nominal DC fixture", async () => {
  const { addComponent, connectPins, createEmptyProject } = await import("../js/core.mjs");
  const { runProjectAnalysis } = await import("../js/analysis-dispatch.mjs");
  const variants = MANUFACTURER_PART_RECORDS.filter(row => row.datasheet?.url.endsWith("/l78.pdf"));
  assert.equal(variants.length, 68);
  for (const { id, ratings: [{ value: output }] } of variants) {
    let project = createEmptyProject();
    for (const part of [id, "power.dc-source", "ground.signal", "passive.resistor"]) {
      project = addComponent(project, part);
    }
    const [regulator, source, ground, load] = project.components;
    source.value = `${output + 4} V`;
    load.value = `${output * 50} Ω`;
    const pin = (part, number) => part.instanceId + ":" + number;
    for (const [a, b] of [
      [pin(source, "+"), pin(regulator, "1")], [pin(source, "-"), pin(ground, "0")],
      [pin(regulator, "2"), pin(ground, "0")], [pin(regulator, "3"), pin(load, "1")],
      [pin(load, "2"), pin(ground, "0")]
    ]) project = connectPins(project, a, b);
    const analysis = runProjectAnalysis(project);
    assert.equal(analysis.state, "complete", analysis.message);
    assert.equal(analysis.result.outputVoltageV, output);
    assert.equal(analysis.result.outputCurrentA, .02);
    assert.equal(analysis.scopeDcRecording.nodes[analysis.scopeDcRecording.preferredNet], output);
    project.components.find(item => item.instanceId === source.instanceId).value = "6 V";
    const blocked = runProjectAnalysis(project);
    assert.equal(blocked.errors[0].code, "L7805_FIXTURE_RANGE");
    assert.equal(blocked.scopeDcRecording, undefined);
  }
});

test("ST L78 through-hole parts retain schematic identities with physical diagnostics", async () => {
  const { addComponent, createEmptyProject, findLibraryPart } = await import("../js/core.mjs");
  const { projectComponentsForView } = await import("../js/view-projection.mjs");
  const { validatePcbFabrication } = await import("../js/pcb-export.mjs");
  const rows = MANUFACTURER_PART_RECORDS.filter(row => row.datasheet?.url.endsWith("/l78.pdf") && !row.footprintAsset);
  assert.equal(rows.length, 51);
  for (const row of rows) {
    const project = addComponent(createEmptyProject(), row.id);
    const [{ instanceId }] = project.components;
    assert.deepEqual(findLibraryPart(row.id).pins, ["1", "2", "3"]);
    assert.equal(projectComponentsForView(project, "schematic").components[0].instanceId, instanceId);
    for (const [view, reason] of [["breadboard", /lead fit/], ["pcb", /finished drill and copper land/]]) {
      const [issue] = projectComponentsForView(project, view).reconciliationItems;
      assert.equal(issue.instanceId, instanceId);
      assert.match(issue.reason, reason);
    }
    const expectedDiagonal = row.package === "TO-220FP" ? "1.22" : "1.12";
    assert.ok(projectComponentsForView(project, "pcb").reconciliationItems[0].reason.includes(
      `Maximum lead diagonal is approximately ${expectedDiagonal} mm before assembly clearance.`));
    assert.equal(project.pcbFabrication?.parts?.length ?? 0, 0);
    project.pcbFabrication = {
      board: { widthMm: 40, heightMm: 24, copperLayers: ["F.Cu"], minimumClearanceMm: 0.2 },
      parts: [{ instanceId, footprint: row.package, technology: "through-hole" }],
      pads: [], routes: []
    };
    assert.match(validatePcbFabrication(project).errors.join("\n"), /Qualify finished drill and copper land/);
  }
});
