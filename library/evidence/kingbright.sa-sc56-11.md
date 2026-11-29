# Kingbright SA56-11 and SC56-11 displays

The [Kingbright selection table](https://www.kingbrightusa.com/webimages/catalog/Through-HoleDisplay-P31-48.pdf) lists eight order codes in this batch. SA56-11 uses common anode and SC56-11 uses common cathode. Both are single-digit through-hole seven-segment families. EWA and SRWA are red variants, GWA is green, and YWA is yellow.

The exact datasheet circuit diagrams agree on the numbered segment assignments: A=7, B=6, C=4, D=2, E=1, F=9, G=10, and DP=5. Pins 3 and 8 are internally common. The drawings show pins 1–5 from left to right on the lower row, and pins 10–6 from left to right on the upper row when viewed from the display face. The recommended PCB layout uses 2.54 mm pitch within each row, 15.24 mm between rows, and ten 1.0 mm holes. Candidate footprints preserve that numbering and add educational 1.8 mm copper lands. Lifecycle, native placement, fabrication and assembly fit, models, and independent review remain open.
## Segment electrical checkpoints

Page 2 of each exact datasheet lists typical and maximum forward voltage at 10 mA and 25 °C. The values agree between the SA and SC versions of each suffix.

| Suffix | Typical forward voltage | Maximum forward voltage | Nominal 5 V test resistance at typical forward voltage |
| --- | ---: | ---: | ---: |
| EWA | 1.90 V | 2.30 V | 310 Ω |
| SRWA | 1.80 V | 2.30 V | 320 Ω |
| GWA | 2.00 V | 2.40 V | 300 Ω |
| YWA | 1.95 V | 2.40 V | 305 Ω |

The resistor values come from `(5 V − typical forward voltage) / 10 mA`. They reproduce the tabulated point under a fixed-drop assumption. The tables also give a 10 µA maximum reverse current at 5 V. These checkpoints support a nominal single-segment DC fixture. Production current tolerance, brightness, multiplexing, and reverse behavior require additional model evidence.

Studio supports the nominal 5 V, 10 mA, 25 °C single-segment fixture for all eight order codes. Use one DC source, the listed series resistor, one segment and at least one common terminal, with signal ground at source negative. The oscilloscope shows calculated steady voltages. Reverse polarity and unsupported test points produce diagnostics.

## Ordering and lifecycle observations

The Kingbright USA exact-part pages show distributor inventory for SA56-11EWA, SA56-11GWA, SC56-11EWA, SC56-11GWA, and SC56-11YWA. These listings establish a distributor availability observation. Manufacturer production status remains unconfirmed.

Kingbright notice S202502003 concerns a plant relocation, with no stated form, fit, function, or specification change. Its proposed first shipment date was September 2025. It contains no exact-code lifecycle decision.

[Kingbright plant relocation notice](https://www.mouser.com/PCN/Kingbright_PCN_No._S202502003___Kingbright_manufacturing_plant_relocation.pdf)
