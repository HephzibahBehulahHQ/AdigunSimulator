# Coilcraft XGL6030 and XGL6060 ordering evidence

The [XGL6030 ordering table](https://www.coilcraft.com/en-us/products/power/shielded-inductors/molded-inductor/xgl/xgl6030/) supplies 21 MEC codes from 0.065 to 18 µH. The [XGL6060 ordering table](https://www.coilcraft.com/en-us/products/power/shielded-inductors/molded-inductor/xgl/xgl6060/) supplies 20 MEC codes from 0.22 to 47 µH. Both list ±20% inductance tolerance. Lifecycle, model validation, and independent review remain pending.

## Symbol and PCB mapping

The [XGL6030 drawing](https://www.coilcraft.com/getattachment/04af5f0e-159c-4c20-b5cf-d118de0d6d2a/xgl6030d.gif?lang=en-US) and [XGL6060 drawing](https://www.coilcraft.com/getattachment/73eea929-3e6a-4a38-af9e-f0d053842c3a/xgl6060d.gif) specify 1.43 × 5.50 mm lands on 4.04 mm centers. The standard-termination maximum heights are 3.10 mm and 6.10 mm respectively. Local pad 1 follows the winding-start stripe.

Studio places all 41 codes in Schematic and PCB. Placement checks compare copper geometry, pin identities, and package outlines with each order code’s asset. The RL fixtures cover XGL6030-102MEC and XGL6060-103MEC. They check winding-start routing, PCB DRC, Gerber, BOM, ideal RL scope data and the breadboard breakout diagnostic. Physical breakout placement, part-specific loss and saturation validation, and independent review remain pending.

## Small-signal AC models

The [XGL6030](https://www.coilcraft.com/getmedia/4d2d72c5-601c-4cca-8f38-e7bbb5a13fef/spice_xgl6030.pdf) and [XGL6060](https://www.coilcraft.com/getmedia/741b88f6-4b3f-4fa3-8a17-c7f243deeda5/spice_xgl6060.pdf) editions of Document 267 supply the zero-bias AC coefficients. Studio supports 40 windings within their individual frequency limits. At 1 MHz, their calculated port inductance is within the published ±20% tolerance. The models exclude DC bias, saturation, temperature rise, and transient behavior.

XGL6060-562MEC remains unavailable. Document 267 lists a 17.1 mΩ series term for the 562 winding, while the ordering specification lists 10.6 mΩ typical and 11.7 mΩ maximum DCR. Manufacturer clarification or port data is needed to establish the intended fit.
