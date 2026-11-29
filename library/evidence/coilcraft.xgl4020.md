# Coilcraft XGL4020 ordering evidence

The [Coilcraft XGL4020 datasheet](https://www.coilcraft.com/getmedia/76c9c081-4945-4c85-9129-9356e1ad6734/xgl4020.pdf) and the [manufacturer ordering table](https://www.coilcraft.com/en-us/products/power/shielded-inductors/molded-inductor/xgl/xgl4020/) support the 15 MEC candidates from 0.040 to 8.2 µH with ±20% tolerance. These use standard termination and 7-inch reel packaging. Lifecycle and independent review remain pending.

## Shared XGL4020 land pattern

The [manufacturer drawing](https://www.coilcraft.com/getattachment/9c9def4a-72ad-4389-8f41-d531b2380a39/xgl4020d.gif?lang=en-US) gives 0.98 × 3.40 mm lands on 2.37 mm centers and a 2.10 mm maximum height for standard termination. Local pad 1 marks the striped winding start. All 15 codes have checksummed symbols and footprints. The native RL fixture covers XGL4020-102MEC and checks the breakout diagnostic, routed PCB, DRC, Gerber, BOM, and ideal RL scope data.

Studio can place the 15 exact order codes on the schematic and PCB using the shared copper pattern. A breadboard breakout requires pin-by-pin continuity evidence. Fourteen order codes support the bounded AC sweep described below. The ideal RL fixture omits saturation, DC resistance, and temperature rise.

For the routed XGL4020-102MEC fixture, the Studio print command produced three visually inspected PDFs. The schematic showed L1, its exact order code and its connection to the RL and return nets. The PCB print showed both pads and the routed copper. The breadboard print showed the breakout diagnostic and omitted physical L1 placement. The fixture passed DRC and produced front copper and board outline Gerbers, plated drill data and a BOM. The print review does not establish breakout fit or fabrication qualification.

## XGL4020-102 small-signal model

Studio applies the model coefficients and frequency bounds individually to the 14 matching winding codes in Document 267-2. Each starts at 100 kHz, with the upper bound listed per part in the inventory. The document lists XGL4020-420 where the current product table lists XGL4020-400MEC. Studio keeps the 400 winding's model unavailable until Coilcraft publishes matching coefficients or confirms equivalence.

The [XGL4020-400MEC product page](https://www.coilcraft.com/en-us/products/power/shielded-inductors/molded-inductor/xgl/xgl4020/xgl4020-400/) routes its SPICE link to the [series model index](https://www.coilcraft.com/en-us/models/spice/?seriesName=XGL4020). The exact ordering row gives 0.040 µH and 0.66 mΩ typical DCR at 25 °C. The 420 model uses a fitted series resistance of 0.85 mΩ. The available sources establish neither an exact 400 model nor equivalence between the windings.

[Coilcraft Document 267](https://www.coilcraft.com/getmedia/61baa897-f477-45c9-af0b-1ac31af89e52/spice_xgl4020.pdf) gives a 0.1–80 MHz range for the XGL4020-102 winding. The [vendor LTspice example](https://www.coilcraft.com/en-us/models/howto/using-coilcrafts-models-in-ltspice/) shows the same coefficients and an AC analysis topology. Its 8.2 mΩ series term agrees with the typical DCR in the ordering table.

As a numerical checkpoint, calculate the parallel admittance of the series winding branch, the frequency-dependent shunt resistor, and the series capacitor/damping resistor. Invert that admittance and add the 8.2 mΩ series term. Using the document's coefficients gives approximately 0.0133 + j0.5944 Ω at 100 kHz, 0.1524 + j5.8120 Ω at 1 MHz, and 4.5545 + j57.9120 Ω at 10 MHz. Studio's Linear AC sweep reproduces these checkpoints for XGL4020-102MEC and rejects sweeps outside the documented range. DC step, saturation, and temperature rise remain outside the runtime model.

The live Studio import and Linear AC controls were exercised with a 1 V AC source, XGL4020-102MEC in series with 100 Ω, and output across the resistor. At 1 MHz the results table showed 0.996801 V peak and −3.32127°. A second run starting at 99,999 Hz showed the frequency-range diagnostic and cleared the result table.
