import { resistanceValue, validateProject, voltageValue } from "./core.mjs";
import { findNativeKingbrightDisplay } from "./native-kingbright-display.mjs";

export function runKingbrightSegmentAnalysis(project) {
  const validation = validateProject(project);
  const base = { engine: "Kingbright nominal single-segment DC fixture", validation, warnings: validation.warnings };
  const block = (code, message) => ({ ...base, state: "blocked", message, errors: [{ code, message }], result: null });
  if (!validation.valid) {
    return { ...base, state: "blocked", message: "Fix the project wiring before running the segment fixture.",
      errors: validation.errors.map(({ rule, message, fix }) => ({ code: rule, message, fix })), result: null };
  }
  const component = project.components.find(item => findNativeKingbrightDisplay(item.libraryId));
  const source = project.components.find(item => item.libraryId === "power.dc-source");
  const load = project.components.find(item => item.libraryId === "passive.resistor");
  const ground = project.components.find(item => item.libraryId === "ground.signal");
  if (!component || !source || !load || !ground || project.components.length !== 4) {
    return block("DISPLAY_FIXTURE_WIRING", "Use one Kingbright display, one DC voltage source, one series resistor, and signal ground.");
  }
  const part = findNativeKingbrightDisplay(component.libraryId);
  const owners = new Map(project.nets.flatMap(net => net.endpoints.map(endpoint => [endpoint, net.id])));
  const terminal = (item, pin) => owners.get(item.instanceId + ":" + pin);
  const positive = terminal(source, "+");
  const negative = terminal(source, "-");
  const segmentPins = part.pins.filter(pin => pin !== "3" && pin !== "8" && terminal(component, pin));
  const common = terminal(component, "3") ?? terminal(component, "8");
  const [segmentPin] = segmentPins;
  const segmentNet = terminal(component, segmentPin);
  const resistorNets = [terminal(load, "1"), terminal(load, "2")];
  const junction = project.nets.find(net => net.id !== positive && net.id !== negative)?.id;
  const between = (nets, a, b) => nets.includes(a) && nets.includes(b);
  if (!positive || !negative || positive === negative || terminal(ground, "0") !== negative ||
      project.nets.length !== 3 || !junction || segmentPins.length !== 1 || !common || !segmentNet ||
      !([common, segmentNet].includes(junction) &&
        (between(resistorNets, positive, junction) && [common, segmentNet].includes(negative) ||
         between(resistorNets, negative, junction) && [common, segmentNet].includes(positive)))) {
    return block("DISPLAY_FIXTURE_WIRING", "Wire exactly one segment and at least one common pin in series with the resistor across the source. Ground source negative.");
  }
  const [anode, cathode] = part.commonAnode ? [common, segmentNet] : [segmentNet, common];
  if (anode === negative || cathode === positive) {
    return block("DISPLAY_FIXTURE_POLARITY", "Reverse the display connection so its segment anode faces source positive and its cathode faces source negative.");
  }
  const voltage = voltageValue(source.value);
  const resistance = resistanceValue(load.value);
  const { forwardVoltageV, testCurrentA } = part.runtimeModel;
  const nominalResistance = (5 - forwardVoltageV) / testCurrentA;
  if (voltage !== 5 || !Number.isFinite(resistance) || Math.abs(resistance - nominalResistance) > 1e-6) {
    return block("DISPLAY_FIXTURE_TEST_POINT", `Use 5 V DC and ${Number(nominalResistance.toFixed(6))} Ω to reproduce this part’s nominal 10 mA datasheet point.`);
  }
  const currentA = (voltage - forwardVoltageV) / resistance;
  return { ...base, state: "complete", errors: [],
    message: "Nominal single-segment DC at the 25 °C datasheet point. Brightness, reverse response, and multiplexing are outside this fixture.",
    result: { kind: "kingbright-segment-dc", segment: part.pinLabels[segmentPin], currentA, forwardVoltageV },
    scopeDcRecording: { kind: "analytical-dc-output", model: "Kingbright nominal segment DC voltage",
      preferredNet: junction, nodes: { [positive]: voltage, [negative]: 0,
        [junction]: anode === junction ? forwardVoltageV : voltage - forwardVoltageV } }
  };
}
