# ST L7805CV through-hole footprint qualification

Scope: exact STMicroelectronics L7805CV, TO-220 single gauge, vertical orientation. The dimensions below are proposed qualification inputs. The native component continues to report a placement diagnostic until physical fit and the PCB land pattern are qualified.

| Feature | Value or requirement |
| --- | --- |
| Pin order | 1 IN, 2 GND, 3 OUT. The tab is GND. |
| Hole positions | Three collinear centers at −2.54, 0, and +2.54 mm relative to pin 2. |
| Plated holes | Target 1.50 mm finished diameter. Confirm 1.45–1.55 mm after plating. Let the fabricator choose the tool diameter. |
| Hole registration | Confirm ±0.05 mm per axis relative to the intended pad center. |
| Copper pads | Proposed nominal diameter 2.15 mm. Confirm allowable etching variation and minimum finished annular ring for the selected stackup. |
| Adjacent pad clearance | 0.39 mm nominal. Confirm finished copper clearance against the board and fabricator rules. |
| Calculated margins | 0.023 mm minimum radial insertion margin and 0.229 mm minimum geometric annular ring before copper etching tolerance. |

[ST DS0422 Rev. 38, Figure 2 and Table 20](https://www.st.com/resource/en/datasheet/l78.pdf) · [Quicktronics advanced fabrication capabilities](https://www.quicktronics.de/wp-content/uploads/2023/02/quicktronics_Technology-Capabilities.pdf)

## Evidence required for release

1. Obtain a documented fabrication review covering finished hole diameter and registration, finished annular ring, copper spacing, and the approved stackup. Record the accepted limits and drawing revision.
2. Measure the finished coupon holes and verify pin 1 orientation against the ST drawing. Record part lot, board lot, equipment, measurements, and sample count.
3. Insert exact L7805CV samples in the approved coupon with all three leads engaging together. Record any binding, lead deformation, or inability to seat. Inspect solder joints and check continuity from each pin to its pad, isolation between nets, and tab continuity to ground.
4. Have an independent reviewer record their name, date, and disposition. Use the approved geometry to validate the native PCB mapping, DRC, Gerber, drill, and BOM before enabling placement.

Breadboard placement has a separate fit requirement. Qualify the lead-to-hole mapping on the intended breadboard before enabling direct insertion there.
