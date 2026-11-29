# Component bank sourcing

The inventory separates placeable definitions, PLC instructions, taxonomy types, and manufacturer ledger records. Generate both public exports with `node scripts/export-component-inventory.mjs` and validate the ledger with `node scripts/validate-part-ledger.mjs`.

The baseline audit recorded 364 placeable definitions, including 25 ladder instructions, 565 taxonomy types across 15 categories, and 18 manufacturer records. Two were in review and none were verified. The first sourcing batch adds Vishay TSOP38438 as a candidate.

The sourcing target is 11,400 distinct orderable manufacturer entries across the twenty families in the component-bank directive. The ledger separately tracks its existing 1,000 verified-record target. An authored symbol, educational footprint, or example mapping is evidence for the corresponding view. Count independently approved parts and validated simulation models separately as those checks finish.

Continue in source-backed batches. Attach exact pin and package evidence, retain the existing verification gates, and validate native placement and analysis before reporting an entry ready for those uses.

## Sourcing coverage after the STMicroelectronics 16 A triac batch

The ledger contains 12,268 manufacturer records. It has 12,266 candidates, two in review and zero independently verified parts. The JSON inventory reports 13 records meeting the evidence check for human review across statuses, 1,855 with symbol assets, 1,759 with footprint assets, and 116 with supported runtime models across the ideal single-byte EEPROM, settled B3F DC, nominal Kingbright segment, and nominal ST adjustable- and fixed-regulator fixtures. The CSV marks those runtime models on the corresponding rows. Asset counts alone do not establish native placement or validated simulation.

| Directive family | Target | Ledger records |
| --- | ---: | ---: |
| Resistors and resistive components | 1,200 | 1,336 |
| Capacitors | 1,200 | 9,072 |
| Inductors and magnetic filters | 600 | 632 |
| Transformers | 200 | 201 |
| Diodes | 600 | 664 |
| Bipolar transistors | 600 | 80 |
| Field-effect transistors | 800 | 4 |
| Other power switching devices | 300 | 24 |
| Analog and timing ICs | 800 | 3 |
| Power-management ICs | 700 | 85 |
| Digital logic ICs | 800 | 9 |
| Memory | 400 | 4 |
| Microcontrollers and programmable devices | 500 | 2 |
| Interface and communication ICs | 400 | 11 |
| Sensors and measurement ICs | 500 | 2 |
| Optoelectronics and isolation | 300 | 1 |
| Displays and user-output devices | 250 | 8 |
| Connectors and interconnects | 500 | 8 |
| Switches and electromechanical devices | 400 | 20 |
| Protection and related devices | 350 | 102 |
| Total | 11,400 | 12,268 |

The D²PAK PCB regression places two ST triacs through Studio's native project API and joins their A2 tabs. It checks the preview net, the front copper Gerber apertures, and DRC rejection of missing copper and a route across the gate land. This fixture covers one routed net. Hardware qualification, simulation, and breakout mapping remain pending.

For D²PAK mechanical clearance, DS2114 Figure 14 and Table 7 give a maximum package width `E` of 10.28 mm, a maximum overall length `H` of 15.85 mm, and a possible 0.5 mm resin-gate protrusion at the positions shown. Figure 15 separately dimensions the solder lands. A placed package outline still needs a verified body-to-land reference. Studio's land and copper checks cover the board outline and copper clearance for the routed fixture. Package-body clearance remains open.

The [SamacSys T1635-600G-TR listing](https://componentsearchengine.com/part-view/T1635-600G-TR/STMicroelectronics) has an exact-part CAD entry. Its download link leads to registration and the public footprint preview could not be retrieved. The public [KiCad TO-263-2 footprint](https://raw.githubusercontent.com/KiCad/kicad-footprints/master/Package_TO_SOT_SMD.pretty/TO-263-2.kicad_mod) references an Infineon package and uses 9.15 mm between the tab center and the lead land centerline. DS2114 Figure 15 gives 10.60 mm for the ST pattern. The 1.45 mm difference leaves the generic CAD origin unsuitable as evidence for the ST body-to-land position.

The 24 ST triac records include qualification limits from DS2114 Tables 2–4 for on-state voltage, gate triggering by quadrant, and holding current. These are maximum ratings under the recorded test conditions. The [T1635 product page](https://www.st.com/en/thyristors-scr-and-ac-switches/t1635.html) links to ST's [version 7.0 PSpice ZIP](https://www.st.com/resource/en/spice_model/standard_snubberless_triacs_pspice.zip). Direct download attempts against ST's primary and regional hosts timed out. Archive contents and redistribution terms remain unverified. Before enabling runtime support, verify the license, exact subcircuit and terminal order, and results against the applicable checkpoints.

The family targets cover 4,163 current records when each family is capped at its target. The other families need 7,237 additional records to meet their individual targets. Continue sourcing underrepresented families and validating native mappings. Prioritize official selection tables that identify exact order codes and include land patterns and electrical limits.
