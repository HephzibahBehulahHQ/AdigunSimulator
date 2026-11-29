# AdigunSimulator deployment runbook

Cloudflare Workers serves the [production site](https://adigunsimulator.hephzibahbehulah.com/). GitHub Actions verifies pull requests and deploys the tested main commit through the cloudflare-production environment.

1. Open a focused pull request and require CI for its exact head. CI runs ledger validation, tests, syntax checks, and the committed static build.
2. Merge through branch protection. The production workflow confirms the commit is still main, then deploys the Worker and its static assets.
3. Check the Cloudflare job result and compare production release.json with the merge commit. Exercise the affected Studio route and inspect any released inventories or assets.
4. If a release regresses, revert through the normal pull request path and verify the resulting deployment.

The build publishes a committed allowlist of runtime files. GitHub repository visibility controls source access. Cloudflare production assets are public by design. Keep credentials in GitHub environment secrets and runtime configuration in the appropriate service. The browser Supabase configuration may contain a publishable client key. Access control is enforced by the backend.
