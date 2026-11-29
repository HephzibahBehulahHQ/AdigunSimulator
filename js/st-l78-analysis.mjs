import { resistanceValue, validateProject, voltageValue } from "./core.mjs";
import { findNativeStL78 } from "./native-st-l78.mjs";

export const l7805DcModel = Object.freeze({
  id: "st-l7805c-dc",
  status: "supported",
  scope: "Nominal ST L78 resistive-load DC fixture at 25 °C",
  sourceUrl: "https://www.st.com/resource/en/datasheet/l78.pdf"
});

// Each entry uses a conservative subset of the DS0422 regulation envelope.
// Values are nominal output, minimum input, maximum input, and output limits.
const limits = new Map([
  ["7805c", [5, 8, 12, 4.75, 5.25]],
  ["7805a", [5, 8, 12, 4.8, 5.2]],
  ["7806c", [6, 9, 13, 5.7, 6.3]],
  ["7806a", [6, 9, 13, 5.76, 6.24]],
  ["7808c", [8, 11, 15, 7.6, 8.4]],
  ["7808a", [8, 11, 15, 7.7, 8.3]],
  ["7885c", [8.5, 12, 16, 8.1, 8.9]],
  ["7809c", [9, 12, 16, 8.55, 9.45]],
  ["7809a", [9, 12, 16, 8.65, 9.35]],
  ["7812c", [12, 15, 19, 11.4, 12.6]],
  ["7812a", [12, 15, 19, 11.5, 12.5]],
  ["7815c", [15, 18, 22, 14.25, 15.75]],
  ["7815a", [15, 18, 22, 14.4, 15.6]],
  ["7818c", [18, 21, 25, 17.1, 18.9]],
  ["7824c", [24, 28, 31, 22.8, 25.2]],
  ["7824a", [24, 28, 31, 23, 25]]
]);

function fixtureLimits(id) {
  if (!findNativeStL78(id)) return undefined;
  const family = id.slice(4, 9);
  return limits.get(family);
}

export const hasL7805DcModel = id => Boolean(fixtureLimits(id));

export function runL7805Analysis(project) {
  const validation = validateProject(project);
  const base = { engine: l7805DcModel.scope, validation, warnings: validation.warnings };
  const block = (code, message) => ({ ...base, state: "blocked", message, errors: [{ code, message }], result: null });
  if (!validation.valid) {
    return { ...base, state: "blocked", message: "Fix the project wiring before running the L78 fixture.",
      errors: validation.errors.map(({ rule, message, fix }) => ({ code: rule, message, fix })), result: null };
  }
  const { components, nets } = project;
  const regulator = components.find(item => hasL7805DcModel(item.libraryId));
  const source = components.find(item => item.libraryId === "power.dc-source");
  const ground = components.find(item => item.libraryId === "ground.signal");
  const load = components.find(item => item.libraryId === "passive.resistor");
  const wiring = "Use one supported L78, one DC source, one load resistor and signal ground. Wire IN to source positive, GND to source negative and ground, and the load from OUT to ground.";
  if (!regulator || !source || !ground || !load || components.length !== 4 || nets.length !== 3) {
    return block("L7805_FIXTURE_WIRING", wiring);
  }
  const owners = new Map(nets.flatMap(net => net.endpoints.map(endpoint => [endpoint, net.id])));
  const terminal = (item, pin) => owners.get(item.instanceId + ":" + pin);
  const input = terminal(regulator, "1");
  const zero = terminal(regulator, "2");
  const output = terminal(regulator, "3");
  const loadNets = [terminal(load, "1"), terminal(load, "2")];
  if (![input, zero, output].every(Boolean) || new Set([input, zero, output]).size !== 3 ||
      input !== terminal(source, "+") || zero !== terminal(source, "-") ||
      zero !== terminal(ground, "0") || !loadNets.includes(output) || !loadNets.includes(zero)) {
    return block("L7805_FIXTURE_WIRING", wiring);
  }
  const inputVoltageV = voltageValue(source.value);
  const resistance = resistanceValue(load.value);
  const [outputVoltageV, minInput, maxInput, minOutput, maxOutput] = fixtureLimits(regulator.libraryId);
  const minResistance = outputVoltageV === 5 ? 110 : Math.ceil(maxOutput / 0.05);
  const maxResistance = outputVoltageV === 5 ? 900 : Math.floor(minOutput / 0.005);
  if (!Number.isFinite(inputVoltageV) || inputVoltageV < minInput || inputVoltageV > maxInput ||
      !Number.isFinite(resistance) || resistance < minResistance || resistance > maxResistance) {
    return block("L7805_FIXTURE_RANGE", `Use ${minInput}–${maxInput} V DC and a ${minResistance}–${maxResistance} Ω resistive load for this nominal L78 fixture.`);
  }
  const outputCurrentA = outputVoltageV / resistance;
  return { ...base, state: "complete", errors: [],
    message: "Nominal steady-state DC estimate from DS0422. Startup, thermal behavior, dropout and protection are outside this fixture.",
    result: { kind: l7805DcModel.id, inputVoltageV, outputVoltageV, outputCurrentA },
    scopeDcRecording: { kind: "analytical-dc-output", model: l7805DcModel.scope, preferredNet: output,
      nodes: { [input]: inputVoltageV, [output]: outputVoltageV, [zero]: 0 } }
  };
}
