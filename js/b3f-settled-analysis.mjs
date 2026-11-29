import { findNativeB3f } from "./native-b3f.mjs";
import { resistanceValue, validateProject, voltageValue } from "./core.mjs";

export function runB3fSettledAnalysis(project) {
  const validation = validateProject(project);
  const base = { engine: "B3F settled DC series fixture", validation, warnings: validation.warnings };
  const block = (code, message) => ({ ...base, state: "blocked", message, errors: [{ code, message }], result: null });
  if (!validation.valid) {
    return { ...base, state: "blocked", message: "Fix the project wiring before running the B3F series fixture.",
      errors: validation.errors.map(({ rule, message, fix }) => ({ code: rule, message, fix })), result: null };
  }

  const switches = project.components.filter(item => findNativeB3f(item.libraryId));
  const source = project.components.find(item => item.libraryId === "power.dc-source");
  const load = project.components.find(item => item.libraryId === "passive.resistor");
  const ground = project.components.find(item => item.libraryId === "ground.signal");
  if (switches.length !== 1 || !source || !load || !ground || project.components.length !== 4) {
    return block("B3F_FIXTURE_WIRING", "Use one Omron B3F switch, one DC voltage source, one resistor, and one signal ground.");
  }

  const [device] = switches;
  const owners = new Map(project.nets.flatMap(net => net.endpoints.map(endpoint => [endpoint, net.id])));
  const terminal = (item, pin) => owners.get(item.instanceId + ":" + pin);
  const positive = terminal(source, "+");
  const negative = terminal(source, "-");
  const resistorNets = [terminal(load, "1"), terminal(load, "2")];
  const switchNets = findNativeB3f(device.libraryId).fixedContactPairs.map(pair => pair.map(pin => terminal(device, pin)).find(Boolean));
  const seriesNets = new Set([...resistorNets, ...switchNets]);
  if (!positive || !negative || terminal(ground, "0") !== negative || project.nets.length !== 3 ||
      seriesNets.has(undefined) || seriesNets.size !== 3 || !seriesNets.has(positive) || !seriesNets.has(negative) ||
      new Set(resistorNets).size !== 2 || new Set(switchNets).size !== 2 ||
      [resistorNets, switchNets].some(nets => nets.includes(positive) && nets.includes(negative))) {
    return block("B3F_FIXTURE_WIRING", "Wire the resistor and one pin from each B3F contact pair in series across the source. Connect signal ground to source negative.");
  }

  const volts = voltageValue(source.value);
  const ohms = resistanceValue(load.value);
  const { minRatedCurrentA, maxRatedCurrentA, pressedResistanceOhm } = findNativeB3f(device.libraryId).runtimeModel;
  const pressedCurrentA = volts / (ohms + pressedResistanceOhm);
  if (!(volts >= 3 && volts <= 24 && ohms > 0 && Number.isFinite(ohms) &&
      pressedCurrentA >= minRatedCurrentA - 1e-12 && pressedCurrentA <= maxRatedCurrentA + 1e-12)) {
    return block("B3F_FIXTURE_LOAD_LIMIT", `Use 3–24 V DC and a positive resistance that gives ${minRatedCurrentA * 1000}–${maxRatedCurrentA * 1000} mA when pressed.`);
  }
  const junction = [...seriesNets].find(net => net !== positive && net !== negative);
  const pressedContactDropV = pressedCurrentA * pressedResistanceOhm;
  const junctionVoltage = switchNets.includes(positive) ? volts - pressedContactDropV : pressedContactDropV;
  return { ...base, state: "complete", errors: [],
    message: "Settled DC only. The released state is ideal open. The pressed state uses the maximum initial contact resistance. Bounce and leakage require measurements.",
    result: { kind: "b3f-settled-dc", releasedCurrentA: 0, pressedCurrentA, pressedContactDropV },
    scopeDcRecording: { kind: "analytical-dc-output", model: "B3F settled pressed-state DC voltage",
      preferredNet: junction, nodes: { [positive]: volts, [negative]: 0, [junction]: junctionVoltage } }
  };
}
