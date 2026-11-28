# Samtec TSW single-row pin and hole mapping

The exact product pages specify tin-plated, single-row, 2.54 mm-pitch through-hole headers with 0.230 in posts.

| Order code | Positions | First-to-last hole centers |
| --- | ---: | ---: |
| [TSW-105-07-T-S](https://www.samtec.com/products/tsw-105-07-t-s) | 5 | 10.16 mm |
| [TSW-106-07-T-S](https://www.samtec.com/products/tsw-106-07-t-s) | 6 | 12.70 mm |
| [TSW-108-07-T-S](https://www.samtec.com/products/tsw-108-07-t-s) | 8 | 17.78 mm |
| [TSW-110-07-T-S](https://www.samtec.com/products/tsw-110-07-t-s) | 10 | 22.86 mm |

The [Samtec PCB layout](https://suddendocs.samtec.com/prints/tsw-xxx-xx-x-x-xx-xxx-footprint.pdf) specifies 2.54 mm center spacing and 1.02 mm nominal holes. Each passive terminal maps to the pad with the same positional number. The PCB spans above are calculated as pitch times the number of intervals. The [series catalogue](https://suddendocs.samtec.com/catalog_english/tsw_th.pdf) also specifies a recommended hole size of 1.02 mm ± 0.03 mm.

The candidate footprint assets use 1.8 mm round copper pads, following the existing educational TSW footprint design. Each nominal drill leaves a 0.39 mm radial annular ring and adjacent copper edges are 0.74 mm apart. Studio places the numbered schematic terminals and corresponding PCB pads on the same part instance. Breadboard shows a fit diagnostic, and analysis reports that a connector model is unavailable. Fabrication tolerances, physical breadboard fit, and independent review remain open.
