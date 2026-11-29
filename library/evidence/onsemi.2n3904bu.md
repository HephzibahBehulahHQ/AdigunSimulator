# onsemi 2N3904BU evidence review

Review state: queued for independent review
Evidence checked: 2026-11-02

## Primary manufacturer evidence

- [onsemi 2N3904 datasheet](https://www.onsemi.com/download/data-sheet/pdf/2n3904-d.pdf)

The datasheet's TO-92 drawing and pin-function listing identify pin 1 as emitter, pin 2 as base, and pin 3 as collector. Those lead functions support the symbol map in the ledger; they do not establish a particular footprint geometry or license for an EDA asset.

The official onsemi PDF was downloaded over HTTPS on 2026-11-13 with content type application/pdf and a `%PDF-` signature. The downloaded file contained 324,812 bytes; SHA-256: `e2b2147b6e9608cc592e7178204f50ca65aaf5fe0dbcb5f30ed2d737ab7a4214`. The PDF bytes are not included in the repository.

## Exact ordering code and review

The [onsemi orderable-parts table](https://www.onsemi.com/products/discrete-power-modules/general-purpose-and-low-vcesat-transistors/2n3904t) lists 2N3904BU as active in TO-92-3, case 135AN, with bulk bag packing. The adjacent 2N3904TA uses a different case and package label.

The ledger records licensed symbol and educational footprint assets, pin maps, and assembly limits. Independent review must check the reconstructed footprint, actual lead fit, and scope of the metadata. No exact-device model is attached.
