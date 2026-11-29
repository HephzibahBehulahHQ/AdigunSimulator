import { resistanceValue, validateProject, voltageValue } from "./core.mjs";

export const l7805DcModel = Object.freeze({
  id: "st-l7805c-dc",
  status: "supported",
  scope: "Nominal ST L7805C resistive-load DC fixture at 25 °C",
  sourceUrl: "https://www.st.com/resource/en/datasheet/l78.pdf"
});

export const hasL7805DcModel = id => id === "st.l7805cdt-tr" || id === "st.l7805cd2t-tr";

export function runL7805Analysis(project) {
  const validation = validateProject(project);
  const base = { engine: l7805DcModel.scope, validation, warnings: validation.warnings };
  const block = (code, message) => ({ ...base, state: "blocked", message, errors: [{ code, message }], result: null });
  if (!validation.valid) {
    return { ...base, state: "blocked", message: "Fix the project wiring before running the L7805C fixture.",
      errors: validation.errors.map(({ rule, message, fix }) => ({ code: rule, message, fix })), result: null };
  }
  const { components, nets } = project;
  const regulator = components.find(item => hasL7805DcModel(item.libraryId));
  const source = components.find(item => item.libraryId === "power.dc-source");
  const ground = components.find(item => item.libraryId === "ground.signal");
  const load = components.find(item => item.libraryId === "passive.resistor");
  const wiring = "Use one supported L7805C, one DC source, one load resistor and signal ground. Wire IN to source positive, GND to source negative and ground, and the load from OUT to ground.";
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
  // DS0422 Table 10 includes 4.75–5.25 V across the wider regulation envelope.
  if (!Number.isFinite(inputVoltageV) || inputVoltageV < 8 || inputVoltageV > 12 ||
      !Number.isFinite(resistance) || resistance < 110 || resistance > 900) {
    return block("L7805_FIXTURE_RANGE", "Use 8–12 V DC and a 110–900 Ω resistive load for the nominal L7805C fixture.");
  }
  const outputVoltageV = 5;
  const outputCurrentA = outputVoltageV / resistance;
  return { ...base, state: "complete", errors: [],
    message: "Nominal steady-state DC estimate from DS0422 Table 10. Startup, thermal behavior, dropout and protection are outside this fixture.",
    result: { kind: l7805DcModel.id, inputVoltageV, outputVoltageV, outputCurrentA },
    scopeDcRecording: { kind: "analytical-dc-output", model: l7805DcModel.scope, preferredNet: output,
      nodes: { [input]: inputVoltageV, [output]: outputVoltageV, [zero]: 0 } }
  };
}
