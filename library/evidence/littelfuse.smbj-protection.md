# Littelfuse SMBJ transient voltage suppressors

The [Littelfuse SMBJ datasheet](https://www.littelfuse.com/assetdocs/tvs-diodes-smbj-series-datasheet?assetguid=ba555e99-a12d-4f72-a0b6-86b06c67171e), revision JC.07/04/25 v4, lists the unidirectional and bidirectional order codes and their reverse stand-off voltages in the electrical characteristics table. This batch captures 51 explicitly listed pairs between 5 V and 250 V. The ordering table identifies their DO-214AA package and standard tape-and-reel option.

The datasheet's functional and package drawings show anode and cathode on the unidirectional devices and identify the cathode by its package band. The catalogue assigns pad 1 to that banded end and pad 2 to the anode. The bidirectional devices have two interchangeable electrical terminals, recorded as terminals 1 and 2. The pad numbers are catalogue conventions. A future footprint must orient its unidirectional pad 1 toward the cathode marking.

The candidate footprints use the page 5 solder-pad drawing. Dimensions J and L give 2.16 mm minimum pad width, I gives 2.26 mm minimum pad height, and K gives a 2.74 mm maximum inner gap. The resulting centers are 4.90 mm apart. Pad 1 is at the banded end for unidirectional devices. Verify fabrication and assembly tolerances before use.

Reverse stand-off voltage is a datasheet operating parameter. Breakdown, clamping, and pulse behavior require their own rated values and conditions. Studio places both schematic and PCB representations with the same terminal IDs. Breadboard prompts for a verified DO-214AA breakout, and analysis reports that a validated device model is unavailable. Breakout fit, model validation, and independent review remain open.
