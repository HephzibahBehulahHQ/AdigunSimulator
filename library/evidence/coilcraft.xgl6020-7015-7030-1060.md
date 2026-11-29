# Coilcraft XGL6020, XGL7015, XGL7030 and XGL1060 ordering evidence

The manufacturer series tables list the selected MEC order codes and their nominal inductances. These candidates use the listed ±20% tolerance.

| Manufacturer series | Codes added | Inductance range |
| --- | ---: | ---: |
| [XGL6020](https://www.coilcraft.com/en-us/products/power/shielded-inductors/molded-inductor/xgl/xgl6020/) | 14 | 0.055–10 µH |
| [XGL7015](https://www.coilcraft.com/en-us/products/power/shielded-inductors/molded-inductor/xgl/xgl7015/) | 7 | 0.20–2.2 µH |
| [XGL7030](https://www.coilcraft.com/en-us/products/power/shielded-inductors/molded-inductor/xgl/xgl7030/) | 14 | 0.24–18 µH |
| [XGL1060](https://www.coilcraft.com/en-us/products/power/shielded-inductors/molded-inductor/xgl/xgl1060/) | 11 | 1–10 µH |

Studio supports schematic and PCB placement for all 46 order codes. Placement tests compare each code’s pads and package outline against its checksummed footprint asset. Physical breadboard placement requires a breakout with verified continuity. Lifecycle evidence and independent review remain pending.

## Small-signal AC models

The Document 267 tables for [XGL6020](https://www.coilcraft.com/getmedia/6592036d-a87a-44c4-8cbe-b0fff9036ced/spice_XGL6020.pdf), [XGL7015](https://www.coilcraft.com/getmedia/5c1d113c-2515-48de-9cb7-032543442921/spice_xgl7015.pdf), [XGL7030](https://www.coilcraft.com/getmedia/f34bfb1b-c416-42fc-b7a4-728cfc2f67bc/spice_xgl7030.pdf), and [XGL1060](https://www.coilcraft.com/getmedia/121ee5c4-0ff0-4e40-a3e8-43219fac3ee6/spice_xgl1060.pdf) provide matching coefficients for all 46 catalogue codes. Studio enforces each winding’s published frequency range. The calculated port inductance at 1 MHz is within ±20% of nominal for each enabled code. The models describe zero-bias small-signal impedance and exclude DC bias, saturation, temperature rise, and transients.

## PCB mapping

All 46 records have checksummed symbols and footprints derived from their linked series drawings. XGL6020 uses 1.43 × 5.50 mm lands at 4.04 mm pitch, XGL7015 and XGL7030 use 1.78 × 6.50 mm at 4.72 mm pitch, and XGL1060 uses 2.38 × 8.50 mm at 6.65 mm pitch. Local pad 1 identifies the winding start. Native RL fixtures exercise the 1 µH code from each series. These fixtures check PCB DRC, Gerber, BOM, ideal scope data and the breakout diagnostic. Physical breakout placement and manufacturer-specific models remain pending.
