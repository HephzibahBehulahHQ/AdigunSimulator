# AdigunSimulator

AdigunSimulator is a browser workspace for building and inspecting circuit projects. Open the [production overview](https://adigunsimulator.hephzibahbehulah.com/) or launch [Studio](https://adigunsimulator.hephzibahbehulah.com/#studio). Both routes use the same browser tab.

## Production baseline

- **Two routes and three Studio views.** The overview links to Studio. Breadboard, Schematic, and PCB share the native project’s component identities and nets. Each view can display an actionable diagnostic when a physical mapping is unavailable.
- **216 native example projects.** The Studio manifest lists 213. The example audit covers all 216 files, with 211 successful bounded analyses or workflows and five deliberate diagnostic fixtures. There are 105 examples with stored PCB data.
- **364 starter definitions and 12,268 manufacturer records.** The taxonomy has 565 types across 15 categories. The manufacturer ledger has 12,203 candidates, 65 in review, and zero independently verified parts toward the 1,000-part target. Supported runtime models are recorded for 356 manufacturer records.
- **Four interface locales.** English, German, Yoruba, and Nigerian Pidgin.
- **Editing and analysis.** Studio supports native JSON import and export, local project storage, view-specific editing, circuit diagnostics, project printouts, and bounded DC, AC, transient, digital, and ladder analyses. The floating oscilloscope displays results for supported signal models. PCB fabrication export depends on valid mappings, routing, and design-rule checks.

The analytical models have documented topology and operating limits. Engineering claims, physical assembly, and manufacturing readiness depend on the evidence for the specific project and parts. Optional cloud saves require a configured account service. Adigun BOT runs local, bounded tools.

## Run and verify

Use Node.js 22 or later. Start the loopback preview with `npm run dev` or `node scripts/serve.mjs`, then open `http://127.0.0.1:4176/`.

```text
npm run validate:library
npm test
npm run check
npm run build -- <new-output-directory>
```

The production build packages committed files. See the [deployment runbook](docs/DEPLOYMENT_RUNBOOK.md). Machine-readable counts are in [the example index](examples/index.json), [the Studio manifest](examples/manifest.json), and [the component inventory](library/component-inventory.json). Candidate data is also available as [CSV](library/component-inventory.csv).

## Repository layout

- `js/` contains the editor, native project model, and analysis modules.
- `examples/` contains native documents, the manifest, and example evidence.
- `library/` contains the part ledger, taxonomy, assets, and generated inventories.
- `tests/` and `scripts/` contain verification and maintenance tooling.
- `cloudflare/` and `.github/workflows/` contain production delivery code.

AdigunSimulator is an HB Elektroniker project.

## Circuit learning

The native DC divider output includes a [Kirchhoff voltage and power-balance experiment](docs/DIVIDER_CONSERVATION_EXPERIMENT.md), using real component edits and the existing circuit solver in all four interface languages.


## Cinematic owner-review preview

The optional cinematic candidate keeps the native divider study/analysis, original guarded Studio and complete original film. Its resting scene follows the approved AdigunSPs top identity/brands, central entry, bottom icon dock and slim footer, with licensed cinematic footage. Production remains unchanged pending approval and local release gates. Actual interactive owner-private review URL and scope are recorded in `development/private-preview-receipt.json`; no account/backend certification is implied.
