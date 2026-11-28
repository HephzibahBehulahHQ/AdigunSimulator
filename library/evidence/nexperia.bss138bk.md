# Nexperia BSS138BK evidence

## BOB-00717 breadboard adapter candidate

Nexperia lists pin 1 as gate, pin 2 as source, and pin 3 as drain. SparkFun lists BOB-00717 as compatible with SOT-23-3 and specifies a 7.62 mm span between header rows. The vendor Eagle board connects U1 pads 1, 2, and 3 to JP1 pins 1, 2, and 3 respectively. U1 pads 4–6 route to JP2 pins 1–3 and are unused with the three-lead device. [Nexperia pin table](https://assets.nexperia.com/documents/data-sheet/BSS138BK.pdf) · [SparkFun product specifications](https://www.sparkfun.com/sparkfun-sot23-to-dip-adapter.html) · [SparkFun v10 Eagle board](https://github.com/sparkfun/SOT23_DIP_Adapter/blob/master/Hardware/SparkFun_SOT23-DIP-Adapter-v10.brd)

The artwork measures 10.16 × 7.62 mm with 2.54 mm pin pitch along each header row. Check the package orientation on the top side, seat the populated header on BB400, and measure continuity from each device lead to its intended hole before accepting a physical mapping. Example 005 continues to show a breadboard reconciliation diagnostic.

- Exact order code and production status: Nexperia product data sheet, https://assets.nexperia.com/documents/data-sheet/BSS138BK.pdf, revision 1 (2011-08-04), sections 2–3.
- Pin map: pin 1 Gate, pin 2 Source, pin 3 Drain (section 2, table 2).
- Package: SOT23 / TO-236AB, three leads (section 3, table 3).
- Package dimensions: body length 2.8–3.0 mm, body width 1.2–1.4 mm, body height 0.9–1.1 mm; lead pitch 1.9 mm and opposing-row pitch 0.95 mm (section 9, figure 18).
- Reflow pad geometry: pin 1 pad 1.7 × 0.7 mm; pins 2 and 3 pads 0.6 × 1.0 mm; dimensions are sourced from figure 19. Asset pad centers are reconstructed from the drawing's labeled span and pitches and need independent inspection.
- Electrical limits: VDS 60 V; VGS ±20 V; ID 360 mA under specified conditions; RDS(on) 1 Ω typical / 1.6 Ω maximum at VGS = 10 V and ID = 350 mA (sections 1 and 5).
- Simulator model: not implemented. These ratings do not make the part electrically modeled.
- Datasheet checksum: not recorded because the official CDN denied the binary download in this environment. Human reviewer and review date are also absent.

The record remains a candidate. The footprint is not ready for review until the datasheet checksum is acquired and checked; the reconstructed coordinates still need independent inspection.
