# Coilcraft XGL4020 ordering evidence

The [Coilcraft XGL4020 datasheet](https://www.coilcraft.com/getmedia/76c9c081-4945-4c85-9129-9356e1ad6734/xgl4020.pdf) and the [manufacturer ordering table](https://www.coilcraft.com/en-us/products/power/shielded-inductors/molded-inductor/xgl/xgl4020/) support the 15 MEC candidates from 0.040 to 8.2 µH with ±20% tolerance. These use standard termination and 7-inch reel packaging. Lifecycle and independent review remain pending.

## Shared XGL4020 land pattern

The [manufacturer drawing](https://www.coilcraft.com/getattachment/9c9def4a-72ad-4389-8f41-d531b2380a39/xgl4020d.gif?lang=en-US) gives 0.98 × 3.40 mm lands on 2.37 mm centers and a 2.10 mm maximum height for standard termination. Local pad 1 marks the striped winding start. All 15 codes have checksummed symbols and footprints. The native RL fixture covers XGL4020-102MEC and checks the breakout diagnostic, routed PCB, DRC, Gerber, BOM, and ideal RL scope data.

Studio can place the 15 exact order codes on the schematic and PCB using the shared copper pattern. A breadboard breakout requires pin-by-pin continuity evidence. Exact-order-code simulation remains pending. The ideal RL fixture does not model saturation, DC resistance, or temperature rise.

For the routed XGL4020-102MEC fixture, the Studio print command produced three visually inspected PDFs. The schematic showed L1, its exact order code and its connection to the RL and return nets. The PCB print showed both pads and the routed copper. The breadboard print showed the breakout diagnostic and omitted physical L1 placement. The fixture passed DRC and produced front copper and board outline Gerbers, plated drill data and a BOM. The print review does not establish breakout fit or fabrication qualification.
