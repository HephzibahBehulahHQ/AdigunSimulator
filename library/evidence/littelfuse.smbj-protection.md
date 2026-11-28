# Littelfuse SMBJ transient voltage suppressors

The [Littelfuse SMBJ datasheet](https://www.littelfuse.com/assetdocs/tvs-diodes-smbj-series-datasheet?assetguid=ba555e99-a12d-4f72-a0b6-86b06c67171e), revision JC.07/04/25 v4, lists the unidirectional and bidirectional order codes and their reverse stand-off voltages in the electrical characteristics table. This batch captures 51 explicitly listed pairs between 5 V and 250 V. The ordering table identifies their DO-214AA package and standard tape-and-reel option.

The datasheet's functional and package drawings show anode and cathode on the unidirectional devices and identify the cathode by its package band. The catalogue assigns pad 1 to that banded end and pad 2 to the anode. The bidirectional devices have two interchangeable electrical terminals, recorded as terminals 1 and 2. The pad numbers are catalogue conventions. A future footprint must orient its unidirectional pad 1 toward the cathode marking.

Reverse stand-off voltage is a datasheet operating parameter. Breakdown, clamping, and pulse behavior require their own rated values and conditions. The symbol assets show the marked cathode and anode on unidirectional variants and symmetric terminals on bidirectional variants. Studio placement, footprint assets, models, and independent review remain open.
