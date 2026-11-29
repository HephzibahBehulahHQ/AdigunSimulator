import assert from "node:assert/strict";
import test from "node:test";
import { addComponent, connectPins, createEmptyProject } from "../js/core.mjs";
import { runProjectAnalysis } from "../js/analysis-dispatch.mjs";

function makeRcLowPass({ startHz = 159.15494309189535, stopHz = startHz, pointsPerDecade = 12 } = {}) {
  let project = createEmptyProject({ name: "Linear AC RC verification" });
  for (const libraryId of ["power.ac-source", "passive.resistor", "passive.capacitor", "ground.signal"]) project = addComponent(project, libraryId);
  const pin = (reference, terminal) => `${project.components.find((item) => item.reference === reference).instanceId}:${terminal}`;
  project = connectPins(project, pin("V1", "+"), pin("R1", "1"));
  project = connectPins(project, pin("R1", "2"), pin("C1", "1"));
  project = connectPins(project, pin("C1", "2"), pin("V1", "-"));
  project = connectPins(project, pin("GND1", "0"), pin("V1", "-"));
  project = {
    ...project,
    components: project.components.map((item) => item.reference === "R1" ? { ...item, value: "1 kΩ" } : item.reference === "C1" ? { ...item, value: "1 µF" } : item),
    linearAcSweep: {
      startHz,
      stopHz,
      pointsPerDecade,
      outputNet: project.nets.find((net) => net.endpoints.includes(pin("R1", "2"))).id
    }
  };
  return project;
}

function makeRlLowPass(inductorId = "passive.inductor") {
  let project = createEmptyProject({ name: "Linear AC RL verification" });
  for (const libraryId of ["power.ac-source", inductorId, "passive.resistor", "ground.signal"]) project = addComponent(project, libraryId);
  const pin = (reference, terminal) => `${project.components.find((item) => item.reference === reference).instanceId}:${terminal}`;
  project = connectPins(project, pin("V1", "+"), pin("L1", "1"));
  project = connectPins(project, pin("L1", "2"), pin("R1", "1"));
  project = connectPins(project, pin("R1", "2"), pin("V1", "-"));
  project = connectPins(project, pin("GND1", "0"), pin("V1", "-"));
  return {
    ...project,
    components: project.components.map((item) => item.reference === "R1" ? { ...item, value: "100 Ω" } : item.libraryId === "passive.inductor" ? { ...item, value: "100 mH" } : item),
    linearAcSweep: { startHz: 159.15494309189535, stopHz: 159.15494309189535, pointsPerDecade: 12, outputNet: project.nets.find((net) => net.endpoints.includes(pin("L1", "2"))).id }
  };
}

test("the exact XGL4020 model reproduces the vendor checkpoints through AC dispatch", () => {
  const project = makeRlLowPass("coilcraft.xgl4020-102mec");
  const runAt = frequencyHz => runProjectAnalysis({ ...project, linearAcSweep: {
    ...project.linearAcSweep, startHz: frequencyHz, stopHz: frequencyHz
  } });
  for (const [frequencyHz, real, imaginary] of [
    [100_000, 0.013251, 0.594396],
    [1_000_000, 0.152425, 5.812049],
    [10_000_000, 4.554492, 57.912023],
    [80_000_000, 413.994620, -549.941384]
  ]) {
    const analysis = runAt(frequencyHz);
    assert.equal(analysis.state, "complete", analysis.message);
    assert.ok(analysis.modelIds.includes("coilcraft-xgl4020-102-ac-v1"));
    const output = analysis.result.samples[0].output;
    assert.ok(Math.abs(output.magnitudeV - 100 / Math.hypot(100 + real, imaginary)) < 1e-8);
    assert.ok(Math.abs(output.phaseDegrees + Math.atan2(imaginary, 100 + real) * 180 / Math.PI) < 1e-6);
  }
  for (const frequencyHz of [99_999, 80_000_001]) {
    const analysis = runAt(frequencyHz);
    assert.equal(analysis.state, "blocked");
    assert.match(analysis.message, /100 kHz–80 MHz/);
  }
});

test("XGL4020 variants enforce their individual Document 267 frequency limits", () => {
  for (const [code, upperMhz] of [
    ["111", 500], ["251", 300], ["331", 120], ["471", 120], ["601", 100], ["821", 90],
    ["152", 60], ["222", 50], ["332", 50], ["472", 35], ["562", 35], ["682", 25], ["822", 25]
  ]) {
    const project = makeRlLowPass(`coilcraft.xgl4020-${code}mec`);
    const startHz = 100_000;
    const stopHz = upperMhz * 1e6;
    const analysis = runProjectAnalysis({ ...project, linearAcSweep: { ...project.linearAcSweep, startHz, stopHz } });
    assert.equal(analysis.state, "complete", analysis.message);
    assert.ok(analysis.modelIds.includes(`coilcraft-xgl4020-${code}-ac-v1`));
    assert.equal(analysis.result.samples.at(-1).frequencyHz, stopHz);
    assert.ok(analysis.result.samples.every(sample => Number.isFinite(sample.output.magnitudeV)));
    const blocked = runProjectAnalysis({ ...project, linearAcSweep: { ...project.linearAcSweep, startHz, stopHz: stopHz + 1 } });
    assert.equal(blocked.state, "blocked");
    assert.match(blocked.message, new RegExp(`XGL4020-${code}MEC.*${upperMhz} MHz`));
  }
  const unsupported = runProjectAnalysis(makeRlLowPass("coilcraft.xgl4020-400mec"));
  assert.equal(unsupported.state, "blocked");
  assert.ok(unsupported.errors.some(error => error.code === "INDUCTOR_MODEL_UNAVAILABLE"));
});

test("XGL4030 AC models use their own bounds and port impedance", () => {
  const ranges = [
    ["450", 1000], ["131", 400], ["301", 200], ["401", 200], ["471", 200], ["621", 200],
    ["761", 200], ["102", 200], ["122", 200], ["152", 150], ["222", 150], ["332", 150],
    ["472", 100], ["562", 100], ["682", 75], ["822", 75], ["103", 50], ["123", 50]
  ];
  for (const [code, upperMhz] of ranges) {
    const project = makeRlLowPass(`coilcraft.xgl4030-${code}mec`);
    const run = (startHz, stopHz) => runProjectAnalysis({
      ...project, linearAcSweep: { ...project.linearAcSweep, startHz, stopHz }
    });
    const upperHz = upperMhz * 1e6;
    const analysis = run(100_000, upperHz);
    assert.equal(analysis.state, "complete", analysis.message);
    assert.ok(analysis.modelIds.includes(`coilcraft-xgl4030-${code}-ac-v1`));
    assert.equal(analysis.result.samples.at(-1).frequencyHz, upperHz);
    assert.ok(analysis.result.samples.every(sample => Number.isFinite(sample.output.magnitudeV)));
    assert.match(run(100_000, upperHz + 1).message, new RegExp(`XGL4030-${code}MEC.*${upperMhz} MHz`));
    if (code === "102") {
      const { output } = run(1e6, 1e6).result.samples[0];
      assert.ok(Math.abs(output.magnitudeV - 100 / Math.hypot(100.232915, 6.276656)) < 1e-8);
      assert.ok(Math.abs(output.phaseDegrees + Math.atan2(6.276656, 100.232915) * 180 / Math.PI) < 1e-6);
    }
  }
  const pending = runProjectAnalysis(makeRlLowPass("coilcraft.xgl4030-271mec"));
  assert.equal(pending.state, "blocked");
  assert.ok(pending.errors.some(error => error.code === "INDUCTOR_MODEL_UNAVAILABLE"));
});

test("Coilcraft model batches reproduce nominal inductance within tolerance at 1 MHz", () => {
  const ranges = {
    xgl5030: { 300: ["181"], 250: ["351", "401", "521", "601"], 200: ["651", "821", "901", "102", "122", "152", "182"],
      100: ["222", "332", "472", "562", "682", "822", "103", "123", "153", "183", "223"] },
    xgl5050: { 350: ["161"], 200: ["331", "501", "561", "721", "821"], 150: ["102", "122", "152", "182", "222", "282", "332", "472"],
      100: ["562", "682", "822", "103"], 75: ["123", "153"], 50: ["183", "223", "333"] },
    xgl6030: { 1000: ["650"], 300: ["181"], 250: ["221"], 200: ["381", "471", "681", "821", "102"],
      150: ["122", "152", "182", "222", "332", "472"], 100: ["562", "682", "822", "103", "123", "153", "183"] },
    xgl6060: { 250: ["221"], 200: ["471"], 150: ["681", "102", "122", "152", "182"],
      100: ["222", "332", "472", "682"], 50: ["822", "103", "123"], 25: ["153", "183", "223", "333", "473"] },
    xgl6020: { 100: ["332", "472", "562", "682", "822", "103"], 150: ["102", "152", "222"], 200: ["471", "681"], 250: ["331"], 300: ["181"], 1000: ["550"] },
    xgl7015: { 100: ["152", "222"], 200: ["381", "561", "821", "102"], 250: ["201"] },
    xgl7030: { 50: ["153", "183"], 100: ["472", "562", "682", "822", "103"], 150: ["222", "332"], 200: ["471", "681", "102", "152"], 250: ["241"] },
    xgl1060: { 100: ["182", "222", "272", "332", "472", "562", "682", "822", "103"], 150: ["102", "152"] },
    xgl1010: { 200: ["271", "521"], 150: ["801", "122"], 100: ["152", "222", "332"],
      50: ["472", "562", "682", "822", "103", "153"], 25: ["223", "333", "473", "563"] },
    xgl1313: { 100: ["152", "222", "332", "472"], 75: ["682"], 50: ["822", "103", "153"], 25: ["223", "333", "473"] },
    xgl3014: { 500: ["801", "102", "142", "182"], 1000: ["820", "101", "201", "331", "471", "651"] },
    xgl3020: { 200: ["222", "332", "452"], 500: ["181", "281", "301", "401", "561", "681", "851", "102", "152"], 1000: ["101"] },
    xgl3512: { 400: ["401", "521", "621", "821", "102", "122"], 500: ["201", "331"], 600: ["101"], 750: ["820", "900"] },
    xgl3515: { 300: ["152", "182", "222"], 400: ["561", "681", "821", "102", "122"], 500: ["101", "181", "221", "331", "451"], 650: ["900"] }
  };
  for (const [family, frequencyGroups] of Object.entries(ranges)) {
    const suffix = ["xgl1010", "xgl1313"].includes(family) ? "med" : "mec";
    for (const [upperMhz, codes] of Object.entries(frequencyGroups)) {
      for (const code of codes) {
        const project = makeRlLowPass(`coilcraft.${family}-${code}${suffix}`);
        const run = stopHz => runProjectAnalysis({
          ...project, linearAcSweep: { ...project.linearAcSweep, startHz: 1e6, stopHz }
        });
        const stopHz = Number(upperMhz) * 1e6;
        const analysis = run(stopHz);
        assert.equal(analysis.state, "complete", analysis.message);
        assert.ok(analysis.modelIds.includes(`coilcraft-${family}-${code}-ac-v1`));
        assert.equal(analysis.result.samples.at(-1).frequencyHz, stopHz);
        const { magnitudeV, phaseDegrees } = analysis.result.samples[0].output;
        const reactanceOhm = -100 * Math.sin(phaseDegrees * Math.PI / 180) / magnitudeV;
        const nominalNanoHenry = Number(code.slice(0, 2)) * 10 ** Number(code[2]);
        const fittedNanoHenry = reactanceOhm / (2 * Math.PI * 1e6) * 1e9;
        assert.ok(Math.abs(fittedNanoHenry / nominalNanoHenry - 1) <= 0.2, `${family}-${code}: ${fittedNanoHenry} nH`);
        assert.equal(run(stopHz + 1).state, "blocked");
      }
    }
  }
  assert.equal(runProjectAnalysis(makeRlLowPass("coilcraft.xgl5030-550mec")).state, "blocked");
  assert.equal(runProjectAnalysis(makeRlLowPass("coilcraft.xgl6060-562mec")).state, "blocked");
});

test("linear AC sweep matches the analytical RC cutoff magnitude and phase", () => {
  const result = runProjectAnalysis(makeRcLowPass());
  assert.equal(result.state, "complete");
  assert.equal(result.engine, "Linear small-signal AC modified nodal analysis");
  assert.equal(result.convergenceState, "converged");
  assert.equal(result.engineVersion, "1.0.0");
  assert.ok(result.numericalEvidence.maximumRelativeResidual <= result.numericalEvidence.relativeResidualLimit);
  assert.equal(result.result.samples.length, 1);
  assert.ok(Math.abs(result.result.samples[0].output.magnitudeV - Math.SQRT1_2) < 1e-10);
  assert.ok(Math.abs(result.result.samples[0].output.phaseDegrees + 45) < 1e-8);
});

test("linear AC sweep samples both requested bounds and rolls off monotonically", () => {
  const result = runProjectAnalysis(makeRcLowPass({ startHz: 10, stopHz: 10000, pointsPerDecade: 10 }));
  assert.equal(result.state, "complete");
  const samples = result.result.samples;
  assert.equal(samples.length, 31);
  assert.equal(samples[0].frequencyHz, 10);
  assert.equal(samples.at(-1).frequencyHz, 10000);
  assert.ok(samples.every((sample, index) => index === 0 || sample.output.magnitudeV < samples[index - 1].output.magnitudeV));
});

test("linear AC modified nodal analysis supports an inductor network", () => {
  const result = runProjectAnalysis(makeRlLowPass());
  assert.equal(result.state, "complete");
  assert.ok(Math.abs(result.result.samples[0].output.magnitudeV - Math.SQRT1_2) < 1e-10);
  assert.ok(Math.abs(result.result.samples[0].output.phaseDegrees + 45) < 1e-8);
});

test("linear AC sweep rejects invalid ranges, unsupported devices, and incomplete pins", () => {
  assert.equal(runProjectAnalysis(makeRcLowPass({ startHz: 0, stopHz: 100 })).state, "blocked");
  assert.equal(runProjectAnalysis(makeRcLowPass({ startHz: 1, stopHz: 1e100, pointsPerDecade: 50 })).state, "blocked");
  assert.equal(runProjectAnalysis({ ...makeRcLowPass(), linearAcSweep: { ...makeRcLowPass().linearAcSweep, outputNet: "MISSING" } }).state, "blocked");
  const unsupported = addComponent(makeRcLowPass(), "diode.led-red");
  assert.equal(runProjectAnalysis(unsupported).state, "unsupported");
  const incomplete = makeRcLowPass();
  const capacitor = incomplete.components.find((item) => item.reference === "C1");
  const broken = { ...incomplete, nets: incomplete.nets.map((net) => ({ ...net, endpoints: net.endpoints.filter((pin) => pin !== `${capacitor.instanceId}:1`) })) };
  assert.equal(runProjectAnalysis(broken).state, "blocked");
});
