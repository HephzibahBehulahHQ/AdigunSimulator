# Coilcraft XGL3520, XGL3530, XGL4012 and XGL4015 ordering evidence

The series tables list these MEC order codes with ±20% inductance tolerance.

| Series | Codes added | Selected inductance range |
| --- | ---: | ---: |
| [XGL3520](https://www.coilcraft.com/en-us/products/power/shielded-inductors/molded-inductor/xgl/xgl3520/) | 14 | 0.1–4.7 µH |
| [XGL3530](https://www.coilcraft.com/en-us/products/power/shielded-inductors/molded-inductor/xgl/xgl3530/) | 15 | 0.1–6.8 µH |
| [XGL4012](https://www.coilcraft.com/en-us/products/power/shielded-inductors/molded-inductor/xgl/xgl4012/) | 8 | 0.033–1.2 µH |
| [XGL4015](https://www.coilcraft.com/en-us/products/power/shielded-inductors/molded-inductor/xgl/xgl4015/) | 12 | 0.1–2.7 µH |

Studio supports schematic and PCB placement for all 49 codes. Placement tests compare each package outline and pad geometry with the exact code’s footprint asset. Lifecycle evidence, model validation, and independent review remain pending.

## PCB and symbol evidence

The XGL3520 and XGL3530 drawings specify 0.81 × 3.20 mm lands on 1.80 mm centers. The XGL4012 and XGL4015 drawings specify 0.98 × 3.40 mm lands on 2.37 mm centers. Each footprint references its drawing and records its own maximum package height. Pad 1 identifies the winding start.

The native RL fixture covers one 1 µH order code per series and checks routing, DRC, Gerber and BOM output, ideal scope data, and the breakout diagnostic.
