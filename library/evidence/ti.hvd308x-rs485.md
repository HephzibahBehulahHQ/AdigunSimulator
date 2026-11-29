# TI HVD308x RS-485 transceivers

The [TI datasheet and package option addendum](https://www.ti.com/lit/ds/symlink/sn65hvd3082e.pdf) list 11 active production order codes in this batch. The records cover the SN65HVD3082E, SN65HVD3085E, SN65HVD3088E, and SN75HVD3082E device families. The order suffix selects an eight-pin VSSOP, SOIC or PDIP package, or the 14-pin SOP package for SN65HVD3088ENSR. The batch excludes obsolete entries and additional suffix variants for the same device and package.

TI SLLS562O Figures 5-1 and 5-2 and Tables 5-1 and 5-2 specify two different top-view pinouts. The eight-pin D, P, and DGK packages use R, active-low RE, DE, D, GND, A, B, and VCC in pin-number order. The catalogue labels active-low RE as `RE_N`.

The 14-pin NS package uses Y and Z for the differential bus on pins 9 and 10. Pins 6 and 7 are GND, pins 13 and 14 are VCC, and pins 1, 8, 11, and 12 are no-connect. Each terminal retains its physical number in the candidate pad map. Candidate symbol assets preserve the physical numbers and electrical types, including each no-connect terminal.

The candidate D0008A SOIC lands use PDF page 34, with 0.050 in pitch, 0.213 in row span, and 0.061 × 0.024 in copper. The DGK0008A VSSOP lands use PDF page 38, with 0.65 mm pitch, 4.40 mm row span, and 1.40 × 0.45 mm copper. The assets use rectangular copper. Corner radii, mask, and paste require fabrication review. The two PDIP candidates reuse the existing educational TI P package pattern tied to TI drawing 4040082/E. It uses 2.54 mm lead pitch and 7.62 mm row spacing. Finished-hole fit remains open. The NS land pattern, Studio placement, models, and independent review remain open.
## PDIP breadboard fit

For SN65HVD3082EP and SN75HVD3082EP, the TI drawing and the BB400 specify a 2.54 mm pitch along each row. The package pattern uses a nominal 7.62 mm row span. The [BB400 contact specification](https://www.busboard.com/documents/datasheets/BPS-DAT-%28BB400%29-Datasheet.pdf) covers 0.4–0.7 mm round wire and 0.635 mm square posts. Fit and contact retention for the formed rectangular TI leads still need direct evidence. For each order code, record the formed span, seat the part across the center gap, and check continuity from each numbered lead to its intended strip. Studio keeps the breadboard mapping diagnostic active until then.

## SN65HVD3088ENSR PCB evidence

TI’s product page links the [MSOP002A mechanical outline](https://www.ti.com/lit/pdf/MSOP002A) for the NS package and a separate [14-pin CAD entry](https://vendor.ultralibrarian.com/TI/embedded/?gpn=SN65HVD3088E&package=NS&pin=14). The outline identifies the package’s leads. A dimensioned copper pattern could not be retrieved from the CAD entry during this review. Keep PCB placement pending until that package-specific footprint can be inspected for pad dimensions, row spacing, pin 1 orientation, and reuse terms.
## Simulation model provenance

TI publishes IBIS 3.2 revision 1.0 files for three SN65HVD308xE devices. Each archive contains one SOIC D model. The eight declared pins match the datasheet’s D-package pin table, including A on pin 6 and B on pin 7. The following hashes identify the original model bytes inspected during review.

| TI archive | IBIS file | Component | SHA-256 |
| --- | --- | --- | --- |
| [SLLC149](https://www.ti.com/lit/zip/SLLC149) | `hvd3082e.ibs` | `HVD3082ED` | `0e36f8775d80e03babcf3237d5ac1d5f7ccd782c44ff6ce9ab13f1f4ba9ce7fb` |
| [SLLC222](https://www.ti.com/lit/zip/SLLC222) | `hvd3085e.ibs` | `HVD3085ED` | `5c31a40cc6c59f0a97aecdff718c949805f52d29e05a0ef6b85e6c37928cc506` |
| [SLLC221](https://www.ti.com/lit/zip/SLLC221) | `HVD3088E.ibs` | `HVD3088ED` | `bfa2f9970081fdd86d42bc8dfac0f658cbb50619e9ca5d92cc7743c288f6299f` |

These models are candidates for SOIC signal-integrity checks. Package parasitics need separate evidence for DGK, P, and NS. No exact SN75 model was located. Studio’s missing-model diagnostic remains active. A future qualification should check differential output at 54 Ω, receiver thresholds, and enable timing under the datasheet’s stated supply and loading conditions. Functional receiver and driver state behavior requires its own validation.

## IBIS waveform and threshold review

All three IBIS files declare 0.8 V low and 2.0 V high for D, DE, and RE, matching the digital logic input boundaries in TI’s recommended operating conditions. Their driver waveforms use a single output loaded through 27 Ω to 2.55 V. The last typical high and low samples are respectively 3.586 V and 1.544 V for SLLC149, 3.545 V and 1.607 V for SLLC222, and 3.586 V and 1.515 V for SLLC221. These are single-ended fixture results. The 54 Ω differential limit in Figure 7-1 requires a two-output test.

The bus I/O entries specify single-ended input limits. TI’s receiver thresholds use the differential voltage between A and B. The driver and receiver waveform tables describe pad transitions under their fixture loads. Enable-to-output timing requires a controlled DE or RE transition and the timing fixture in the datasheet. Receiver switching and enable timing remain unqualified for Studio.

## 54 Ω differential DC check

The three vendor archives gave identical load-line results from their driver DC tables. The calculation placed a 54 Ω resistor between one asserted high output and one asserted low output. It interpolated the pull-up and pull-down voltage drops at the same trial current, then found the current where the supply minus both drops equaled the resistor drop. All roots were within the tabulated current range.

| IBIS column | Supply | Calculated differential |
| --- | ---: | ---: |
| Typical | 5.0 V | 2.070536 V |
| Minimum | 4.5 V | 1.692547 V |
| Maximum | 5.5 V | 2.458165 V |

All three calculated columns exceed the datasheet’s 1.5 V minimum for the 54 Ω load in Table 6.6 and Figure 7-1. This check uses the DC buffer tables and ideal interconnect. Package resistance, external common-mode tests, dynamic behavior, receiver operation, and Studio runtime qualification remain outside its scope.
## Receiver and enable qualification limits

Each TI archive contains only an IBIS file with logic-input, bus-I/O, and receiver-output buffer definitions. The files have no differential pin declaration or circuit linkage that drives the receiver output from A−B, DE, or RE. The receiver output waveform therefore represents a buffer transition once its state has been selected. Testing a transceiver’s switching behavior requires a model that connects those buffer states to the device inputs, or bench measurements.

TI SLLS562O §6.7 gives a rising receiver threshold of −85 to −10 mV and a falling threshold of −200 to −115 mV for the stated ±8 mA output loads. A receiver test should sweep A−B in both directions and record where R switches. The §6.9 driver enable test uses 110 Ω and RE low. Its maximum time is 7,000 ns for HVD3082E, 2,500 ns for HVD3085E, and 30 ns for HVD3088E. The §6.10 receiver enable test uses 15 pF and DE at 3 V. It allows 50 ns for the first two variants and 30 ns for HVD3088E. Shutdown recovery uses different conditions and needs a separate test.
