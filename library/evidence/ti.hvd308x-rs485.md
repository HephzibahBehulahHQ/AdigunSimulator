# TI HVD308x RS-485 transceivers

The [TI datasheet and package option addendum](https://www.ti.com/lit/ds/symlink/sn65hvd3082e.pdf) list 11 active production order codes in this batch. The records cover the SN65HVD3082E, SN65HVD3085E, SN65HVD3088E, and SN75HVD3082E device families. The order suffix selects an eight-pin VSSOP, SOIC or PDIP package, or the 14-pin SOP package for SN65HVD3088ENSR. The batch excludes obsolete entries and additional suffix variants for the same device and package.

TI SLLS562O Figures 5-1 and 5-2 and Tables 5-1 and 5-2 specify two different top-view pinouts. The eight-pin D, P, and DGK packages use R, active-low RE, DE, D, GND, A, B, and VCC in pin-number order. The catalogue labels active-low RE as `RE_N`.

The 14-pin NS package uses Y and Z for the differential bus on pins 9 and 10. Pins 6 and 7 are GND, pins 13 and 14 are VCC, and pins 1, 8, 11, and 12 are no-connect. Each terminal retains its physical number in the candidate pad map. Candidate symbol assets preserve the physical numbers and electrical types, including each no-connect terminal.

The candidate D0008A SOIC lands use PDF page 34, with 0.050 in pitch, 0.213 in row span, and 0.061 × 0.024 in copper. The DGK0008A VSSOP lands use PDF page 38, with 0.65 mm pitch, 4.40 mm row span, and 1.40 × 0.45 mm copper. The assets use rectangular copper. Corner radii, mask, and paste require fabrication review. The two PDIP candidates reuse the existing educational TI P package pattern tied to TI drawing 4040082/E. It uses 2.54 mm lead pitch and 7.62 mm row spacing. Finished-hole fit remains open. The NS land pattern, Studio placement, models, and independent review remain open.
## SN65HVD3088ENSR PCB evidence

TI’s product page links the [MSOP002A mechanical outline](https://www.ti.com/lit/pdf/MSOP002A) for the NS package and a separate [14-pin CAD entry](https://vendor.ultralibrarian.com/TI/embedded/?gpn=SN65HVD3088E&package=NS&pin=14). The outline identifies the package’s leads. A dimensioned copper pattern could not be retrieved from the CAD entry during this review. Keep PCB placement pending until that package-specific footprint can be inspected for pad dimensions, row spacing, pin 1 orientation, and reuse terms.
