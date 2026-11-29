# STMicroelectronics LM358DT evidence review

Review state: candidate; not verified  
Evidence checked: 2026-11-02

## Primary manufacturer evidence

- [ST LM358DT product and lifecycle page](https://www.st.com/en/amplifiers-and-comparators/lm358.html)
- [LM358 datasheet, DocID2163 revision 15](https://www.st.com/resource/en/datasheet/lm358.pdf)

ST lists the exact LM358DT order code as active in the SO-8 package. The datasheet pin diagram gives:

| Pin | Signal | Logical electrical type |
|---:|---|---|
| 1 | OUT1 | analog |
| 2 | IN1− | analog |
| 3 | IN1+ | analog |
| 4 | VCC− | power-in |
| 5 | IN2+ | analog |
| 6 | IN2− | analog |
| 7 | OUT2 | analog |
| 8 | VCC+ | power-in |

## Operating conditions and assembly

DocID2163 Rev. 15 Table 2 gives a 3–30 V supply range and 0–70 °C operating free-air range. Table 2 also gives the input common-mode limits. Consult Table 3 for output swing under load. Table 8 identifies LM358DT as SO8 tape and reel.

A solderless breadboard requires a compatible SO-8 breakout with all eight pins mapped. No alternate has been qualified. The ledger links the candidate symbol and PCB footprint assets and their checksums.

The ledger records the SHA-256 and byte count for the [distributor-hosted copy of ST DocID2163 Rev. 15](https://www.ic-components.it/files/8c/LM358DT.pdf).

## Verification still required

- Independently inspect pad numbering, geometry, and metadata before sign-off.
- ST lists a PSpice model. Retrieval, license review, and simulation qualification remain pending.

The record is queued for independent review and is excluded from the verified-part count.
