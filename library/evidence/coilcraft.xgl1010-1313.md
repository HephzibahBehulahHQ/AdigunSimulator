# Coilcraft XGL1010 and XGL1313 ordering evidence

The [XGL1010 series table](https://www.coilcraft.com/en-us/products/power/high-voltage-inductors/xgl/xgl1010/) lists 17 MED codes from 0.27 to 56 µH. The [XGL1313 series table](https://www.coilcraft.com/en-us/products/power/high-voltage-inductors/xgl/xgl1313/) lists 11 MED codes from 1.5 to 47 µH. The records use the nominal inductance and ±20% tolerance of those listed order codes. Studio supports schematic and PCB placement for all 28 codes. Lifecycle evidence and independent review remain pending.

## Symbol and PCB mapping

The [XGL1010 drawing](https://www.coilcraft.com/getattachment/d836bde2-3b61-4037-a3a3-180bb07ed709/xgl1010d.gif?lang=en-US) specifies 2.38 × 8.50 mm lands on 6.65 mm centers and a 10 mm maximum height. The [XGL1313 drawing](https://www.coilcraft.com/getattachment/1e95a404-a436-4fb4-911b-6d43e31d12dc/xgl1313d.gif?lang=en-US) specifies 2.98 × 11.20 mm lands on 8.60 mm centers and a 13 mm maximum height. Local pad 1 follows the winding-start stripe.

All 28 candidates have checksummed assets. The native fixtures exercise XGL1010-122MED and XGL1313-152MED and check PCB DRC, Gerber, BOM identity, ideal RL scope data and the breadboard breakout diagnostic. Physical breakout placement and independent review remain pending.

## Small-signal AC models

The [XGL1010](https://www.coilcraft.com/getmedia/c01db688-9f5f-48cd-b179-bfc6ed7bfc5b/spice_xgl1010.pdf) and [XGL1313](https://www.coilcraft.com/getmedia/196738a3-cd58-432f-b7ef-c75400c822cc/spice_xgl1313.pdf) editions of Document 267 provide zero-bias coefficients for the windings used in all 28 MED order codes. Studio enforces the published frequency bounds for each winding. The calculated port inductance at 1 MHz is within ±20% of nominal for all 28 models. DC bias, saturation, temperature rise, and transients are outside the supported model.
