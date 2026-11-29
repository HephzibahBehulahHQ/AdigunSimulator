# Omron B3F tactile switches

The [Omron B3F model list](https://components.omron.com/sg-en/products/switches/B3F) identifies 20 B3F-1-series order codes in this batch as in production. The [A070-E1 datasheet](https://components.omron.com/us-en/system/files/2023-01/datasheet_pdf/A070-E1.pdf) provides ordering and mechanical information by variant.

Pages 4 and 5 identify 6 × 6 mm through-hole packages without a ground terminal. The B3F-105 variants have a projected plunger. The B3F-100, -102, -106, and -107 variants in this batch use flat-plunger drawings. In the terminal diagram’s top view, the upper row is 4–3 and the lower row is 2–1. Pins 1 and 2 share one contact, and pins 3 and 4 share the other. The normally open switch joins the two contacts when pressed. The parts carry no physical pin numbers.

The reference PCB drawing specifies 6.5 ± 0.1 mm horizontal and 4.5 ± 0.1 mm vertical hole spacing, with four 1.0 ± 0.05 mm holes for a 1.6 mm board. Candidate footprints use the reference hole centers and 1.0 mm nominal drill with 1.8 mm educational copper lands. Symbols draw the two permanent contact pairs and the normally open bridge. Studio placement, physical fit, dynamic contact behavior, and independent review remain open.
## Contact model qualification

Omron A070-E1 page 3 gives a 5 ms maximum bounce time, a 100 mΩ maximum initial contact resistance, and at least 100 MΩ insulation resistance at 250 VDC. The rated resistive load is 3–24 VDC and 1–50 mA, with a 100 µA lower current limit for the `-G` variants. The 10 µA at 1 VDC entry is a reference minimum applicable load.

These limits support checks for a bounded switch model. An open-state model should preserve the permanent terminal pairs and isolate the two contacts. A settled pressed-state model should connect the pairs and respect the initial resistance limit. Omron supplies a bounce duration limit without a pulse count or waveform, so validating transient bounce behavior requires measured traces. Studio supports the single-switch DC series fixture with one resistive load and signal ground.

### Settled contact calculation

For an educational DC fixture, use an ideal open between the two contact groups when released and 0.1 Ω between them when pressed. The released state assumes zero current. The pressed state uses the maximum initial contact resistance as a conservative value. In a series resistive fixture, `I = V / (Rload + 0.1 Ω)`, which gives a 5 mV contact drop at 50 mA. Calculations covered both current limits at 3 V and 24 V for each of the 20 parts. The ideal open assumption supplies no leakage prediction, and the datasheet insulation test uses 250 VDC. Studio reports released current, pressed current, and pressed contact drop after checking the series wiring and rated load. Measured switching behavior remains open.
