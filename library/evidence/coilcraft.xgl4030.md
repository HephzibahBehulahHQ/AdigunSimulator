# Coilcraft XGL4030 ordering evidence

The [Coilcraft series specification](https://www.coilcraft.com/en-us/products/power/high-voltage-inductors/xgl/xgl4030/) and [short-form catalog](https://www.coilcraft.com/getmedia/d46871f9-0aed-4757-ae22-69277909da05/ShortFormCatalog.pdf) list the 19 MEC order codes added here, from 0.045 to 12 µH, with ±20% inductance tolerance. These use standard termination and the 7-inch reel. The package drawing is referenced by the [series datasheet](https://www.coilcraft.com/getmedia/032d9c73-4222-482f-b6bc-7808590e27c9/xgl4030.pdf). Lifecycle, native view mapping, simulation validation and independent review are pending.

## XGL4030-102MEC native mapping

The [manufacturer drawing](https://www.coilcraft.com/getattachment/7914338e-f23b-45de-aa1d-e782ba7e954b/xgl4030d.gif?lang=en-US) specifies 0.98 × 3.40 mm lands on 2.37 mm centers. Local pad 1 follows the winding-start stripe. The native RL fixture checks the rotated pad position, intended net, DRC, PCB preview, front-copper Gerber aperture, BOM order code and ideal RL scope output. Physical breadboard placement requires a documented breakout. Manufacturer-specific loss and saturation validation and independent review remain pending.

## Shared XGL4030 land pattern

All 19 XGL4030 order codes use the series drawing’s 0.98 × 3.40 mm lands on 2.37 mm centers. Each ledger record has its own checksummed symbol and footprint. Studio places all 19 codes in Schematic and PCB and shows the breakout diagnostic in Breadboard. The native RL fixture covers XGL4030-102MEC.

[Coilcraft Document 267](https://www.coilcraft.com/getmedia/f781ec7c-521b-48c6-b53f-5d64dfcde69c/spice_xgl4030.pdf) lists zero-bias AC models for all 19 windings. Studio supports 18 with their individual frequency limits, starting at 100 kHz. The XGL4030-102MEC checkpoint at 1 MHz is approximately 0.2329 + j6.2767 Ω. The 271 row's fitted winding inductance term crosses zero inside its tabulated range. Its full port impedance still needs comparison with vendor evidence before enabling that row.

For XGL4030-271MEC, using all branches of the Document 267 fit gives approximately 0.03004 + j0.86702 Ω at 1 MHz. The resulting port inductance, Im(Z)/(2πf), is 0.1380 µH. The [Coilcraft series specification](https://www.coilcraft.com/en-us/products/power/shielded-inductors/molded-inductor/xgl/xgl4030/) gives 0.27 µH ±20% at 1 MHz, 0.1 Vrms, and zero DC bias. The calculated result is below the specified 0.216 µH lower limit. Keep this row unavailable pending corrected coefficients or clarification from Coilcraft.
