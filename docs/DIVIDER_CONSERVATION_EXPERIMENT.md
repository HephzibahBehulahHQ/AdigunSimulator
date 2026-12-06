# Native divider: voltage and power balance

Open Examples, load **DC Voltage Divider**, then Run. The existing Simulation Output panel now shows the two resistor voltage drops, circuit current and individual dissipations alongside Kirchhoff's voltage equation and the source-to-resistor power equation.

For the shipped 9 V / 1 kΩ / 2 kΩ circuit:

- Current: 3 mA.
- Voltage: 9 V = 3 V + 6 V.
- Power delivered by the source: 27 mW = 9 mW + 18 mW dissipated in the resistors.

Select each resistor in Schematic view, edit its value in Properties and Apply. Double both resistances to 2 kΩ and 4 kΩ, then Run: the output remains 6 V while current and resistor powers halve. Reverse the source to −9 V: current and signed voltage drops reverse; resistor dissipations remain positive. A zero-volt supply produces zero current and power.

This is a teaching presentation of the existing topology-checked, unloaded DC divider solver. It uses the current project and completed analysis, rejects stale/nonfinite/unsupported results, and does not change the solver, component mappings, Breadboard/Schematic/PCB, project format, scope data, account policy or cloud services. Resistance must remain positive. No load, tolerance, heating or transient response is included. Power values are W internally and displayed in mW; voltage is V and current is A internally/mA on screen.

## Verification

- 7 focused tests: SI values, signed/zero supply, doubling-resistance experiment, stale result rejection after component edit, invalid resistance/wiring, corrupt results and four native languages.
- Full native suite: 904 passed; syntax check passed; publication build passed with a separate output directory.
- Local Chromium using only the existing synthetic account fixture: loaded the actual example, ran the native model, checked both equations, selected all three existing views, edited R1 to 2 kΩ through Properties and reran to 2.25 mA / 4.5 V + 4.5 V. Eight viewport/language cases (1440 and 390 px, EN/DE/YO/PCM) passed with no page errors. No real user/provider requests.
- No new example, component footprint, PCB route or print/fabrication behavior was introduced. Existing physical mapping limits remain unchanged; this increment makes no new fabrication claim.

Publication and live acceptance must be recorded separately after exact-head CI and the existing publisher succeed.
