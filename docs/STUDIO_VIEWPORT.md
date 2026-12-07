# Native Studio on short screens

The landing stays free and the existing Studio route, account gate, circuit model and project storage stay independent of this layout.

At700px screen height or less, the native menus occupy one scrollable row. Their original commands open in bounded popovers, including translated menus. The main breadboard, schematic or PCB view retains the available height; the secondary overview keeps its native maximize buttons. Library and inspector drawers retain their existing behavior.

Running or stepping a simulation, or choosing an output tab, opens a temporary readable output sheet. Close or Escape returns to the same circuit. Taller Studio windows retain their original inline output. The native simulation engine, current/voltage/power results, import/export and account/session adapter are unchanged.

Validation: full native unit suite and syntax checks, focused menu-boundary/output-lifecycle tests, Chromium/WebKit short viewport and menu hit checks, native divider run/edit/report and return across all three linked representations. Production publication requires the existing repository CI and sole Cloudflare publisher; a source commit is not a live-release claim.
