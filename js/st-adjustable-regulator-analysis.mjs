import { resistanceValue, validateProject, voltageValue } from "./core.mjs";
import { findNativeStAdjustableRegulator, findNativeStLowCurrentRegulator } from "./native-st-adjustable-regulator.mjs";

export const regulatorDcModel = Object.freeze({
  id: "st-adjustable-regulator-dc",
  status: "supported",
  scope: "Nominal ST LM217/LM317 resistive-divider DC fixture at 25 °C",
  sourceUrl: "https://www.st.com/resource/en/datasheet/lm317.pdf"
});
export const lowCurrentRegulatorDcModel = Object.freeze({
  ...regulatorDcModel,
  scope: "Nominal ST LM217L/LM317L resistive-divider DC fixture at 25 °C",
  sourceUrl: "https://www.st.com/resource/en/datasheet/lm317l.pdf"
});

export function runStAdjustableRegulatorAnalysis(project) {
  const validation = validateProject(project);
  const components = project?.components ?? [];
  const regulator = components.find(item =>
    findNativeStAdjustableRegulator(item.libraryId) || findNativeStLowCurrentRegulator(item.libraryId));
  const lowCurrent = findNativeStLowCurrentRegulator(regulator?.libraryId);
  const model = lowCurrent ? lowCurrentRegulatorDcModel : regulatorDcModel;
  const base = { engine: model.scope, validation, warnings: validation.warnings };
  const block = (code, message) => ({ ...base, state: "blocked", message, errors: [{ code, message }], result: null });
  if (!validation.valid) {
    return { ...base, state: "blocked", message: "Fix the project wiring before running the regulator fixture.",
      errors: validation.errors.map(({ rule, message, fix }) => ({ code: rule, message, fix })), result: null };
  }
  const { nets } = project;
  const source = components.find(item => item.libraryId === "power.dc-source");
  const ground = components.find(item => item.libraryId === "ground.signal");
  const resistors = components.filter(item => item.libraryId === "passive.resistor");
  const wiring = "Use one supported regulator, one DC source, signal ground, and two resistors. Connect IN to source positive, OUT through R1 to ADJ, and ADJ through R2 to source negative and ground.";
  if (!regulator || !source || !ground || resistors.length !== 2 || components.length !== 5 || nets.length !== 4) {
    return block("REGULATOR_FIXTURE_WIRING", wiring);
  }
  const owners = new Map(nets.flatMap(net => net.endpoints.map(endpoint => [endpoint, net.id])));
  const terminal = (item, pin) => owners.get(item.instanceId + ":" + pin);
  const so8 = lowCurrent?.package === "SO-8";
  const input = terminal(regulator, so8 ? "1" : lowCurrent ? "2" : "3");
  const outputs = so8 ? ["2", "3", "6", "7"] : lowCurrent ? ["3"]
    : findNativeStAdjustableRegulator(regulator.libraryId).package === "SOT-223" ? ["2", "4"] : ["2"];
  const output = outputs.map(pin => terminal(regulator, pin)).find(Boolean);
  const adjust = terminal(regulator, so8 ? "4" : "1");
  const zero = terminal(source, "-");
  const connects = (item, a, b) => {
    const first = terminal(item, "1");
    const second = terminal(item, "2");
    return (first === a && second === b) || (first === b && second === a);
  };
  const upper = resistors.find(item => connects(item, output, adjust));
  const lower = resistors.find(item => connects(item, adjust, zero));
  if (![input, output, adjust, zero].every(Boolean) || new Set([input, output, adjust, zero]).size !== 4 ||
      terminal(source, "+") !== input || terminal(ground, "0") !== zero || !upper || !lower) {
    return block("REGULATOR_FIXTURE_WIRING", wiring);
  }
  const vin = voltageValue(source.value);
  const r1 = resistanceValue(upper.value);
  const r2 = resistanceValue(lower.value);
  if (![vin, r1, r2].every(value => Number.isFinite(value) && value > 0)) {
    return block("REGULATOR_FIXTURE_VALUES", "Set a positive DC supply and positive finite resistances.");
  }
  // DS0433 Tables 3–5 and DocID2168 Tables 4–5 specify the shared nominal values.
  const referenceVoltageV = 1.25;
  const adjustCurrentA = 50e-6;
  const lowOutput = 1.2 * (1 + r2 / r1);
  const highOutput = 1.3 * (1 + r2 / r1) + 100e-6 * r2;
  const outputCurrentA = referenceVoltageV / r1;
  if (1.2 / r1 < 0.01 || 1.3 / r1 > 0.05 || vin - highOutput < 3 || vin - lowOutput > 10 ||
      highOutput > 37 || (vin - lowOutput) * (1.3 / r1) + vin * 100e-6 > 0.25) {
    return block("REGULATOR_FIXTURE_RANGE", "Choose a divider and supply that keep output current within 10–50 mA, headroom within 3–10 V, and estimated regulator dissipation at or below 0.25 W across the datasheet limits.");
  }
  const adjustVoltageV = (outputCurrentA + adjustCurrentA) * r2;
  const outputVoltageV = referenceVoltageV + adjustVoltageV;
  return { ...base, state: "complete", errors: [],
    message: `Nominal 25 °C DC estimate from ${lowCurrent ? "DocID2168" : "DS0433"}. Dropout, thermal behavior, transients and current limiting are outside this fixture.`,
    result: { kind: regulatorDcModel.id, inputVoltageV: vin, outputVoltageV, adjustVoltageV, referenceVoltageV, outputCurrentA },
    scopeDcRecording: { kind: "analytical-dc-output", model: model.scope, preferredNet: output,
      nodes: { [input]: vin, [output]: outputVoltageV, [adjust]: adjustVoltageV, [zero]: 0 } }
  };
}
