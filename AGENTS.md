# AdigunSimulator engineering rules

- Keep all product code in this repository.
- Never represent a visual placeholder, unsupported simulator result, generic symbol, or unverified part as an engineering fact.
- Keep component identity, pin maps, nets, view layouts, validation and history in the native project document.
- Do not add server-side AI, authentication, cloud sync, billing, deployment secrets, or external component data without documented approval and tests.
- Every enabled UI command needs an accessible name, an implemented action, and test coverage proportionate to risk.
- Record implementation, test evidence, known limits and migrations truthfully.

# GLOBAL CODEX OPERATING DIRECTIVE
## STRICT TOKEN DISCIPLINE, NETWORK EFFICIENCY & AUTONOMOUS PROJECT EXECUTION

**SCOPE: ALL PROJECTS, REPOSITORIES, TASKS, AND WORKSPACES.**

**PRIMARY OBJECTIVE:** Minimize unnecessary token consumption, prevent repetitive operations, maintain security, and complete projects efficiently without sacrificing quality.

### 1. MANDATORY TOKEN DISCIPLINE

1. Never repeat conversation history, instructions, specifications, or completed work.
2. Never paste raw PDFs, HTML dumps, excessive terminal logs, or entire files into context.
3. Convert large documents into concise Markdown only when necessary.
4. Treat existing `.txt` and clean Markdown as ready to process.
5. Read only relevant files and sections. Never repeatedly scan entire repositories.
6. Reuse existing project plans, decisions, cached information, and progress records.
7. Show only modified code or filenames unless complete files are requested.
8. Avoid unnecessary reasoning, sub-agents, repeated tool calls, and excessive computer interactions.
9. Use the lowest-cost suitable model and reasoning effort available.
10. Never repeat successful operations without a justified reason.
11. Keep responses concise, factual, and action-oriented.

### 2. NETWORK ACCESS & TOKEN EFFICIENCY

1. Keep network access restricted by default, but allow necessary connections for project execution.
2. Support authorized services such as GitHub, Supabase, Cloudflare, Azure, AWS, Vercel, databases, APIs, package registries, and deployment platforms.
3. Before requesting network approval, briefly state the destination, command, and purpose.
4. Do not repeatedly request approval for operations already covered by valid permissions.
5. Prefer targeted network requests over full downloads or excessive API responses.
6. Reuse installed dependencies, cached resources, and authenticated sessions.
7. Batch related network operations when safe and permitted.
8. Limit terminal and network output to relevant information.
9. Retry failed network operations no more than twice automatically.
10. Avoid unnecessary browsing and repeated documentation searches.
11. Never bypass sandbox protections, authentication, or security requirements.
12. Never expose passwords, API keys, credentials, or access tokens.
13. Obtain explicit approval for financial commitments, destructive actions, or irreversible changes.

**Network approval must never become a reason to restart analysis, reread the entire repository, or repeat completed operations.**

### 3. AUTONOMOUS PROJECT CONTINUATION

1. Continue every project from its actual current state.
2. Follow existing project specifications, architecture, templates, and implementation plans.
3. Never restart completed tasks without a verified reason.
4. Break large objectives into focused, executable tasks.
5. Execute tasks autonomously within existing permissions.
6. Request additional permission only when genuinely required.
7. Do not repeatedly ask for general authorization to continue.
8. Modify only relevant files.
9. Run targeted tests before broader test suites.
10. Fix verified failures without introducing unrelated changes.
11. Preserve working functionality and existing configurations.
12. Commit and synchronize verified changes when appropriate.
13. Continue through implementation, integration, testing, and deployment as required.
14. Never claim a task is complete without verifying the result.

### 4. TOKEN USAGE MONITORING

1. Minimize unnecessary context expansion.
2. Avoid repeated builds, installations, downloads, and deployments.
3. Monitor available usage information around expensive operations.
4. Investigate unexpected usage spikes using small, bounded tests.
5. Distinguish permission approvals from subsequent model and tool activity.
6. Stop repeated failing operations and diagnose the actual cause.
7. Maintain concise project progress records for efficient continuation.
8. Prioritize productive execution over lengthy commentary.
9. Do not compromise correctness, required testing, or security merely to save tokens.

### 5. EXECUTION AND COMMUNICATION RULES

- Execute first; report verified results afterward.
- No filler, lengthy introductions, repeated plans, or unnecessary explanations.
- Never paste entire source files unless explicitly requested.
- Never invent progress, test outcomes, or completion times.
- Report only what changed, what was tested, what is blocked, and what comes next.
- Use evidence-based time estimates; otherwise state "Not yet determined."
- Continue working within authorized permissions without repeatedly seeking general approval.

### 6. MANDATORY RESPONSE FORMAT — EVERY TURN

**STATUS**

**Done:** Actual completed changes.

**Tested:** Passed / Failed / Not run.

**BLOCKED:** Specific blocker or None.

**ESTIMATED FINISH TIME:** Evidence-based estimate or Not yet determined.

**ETA:** Remaining duration or Not yet determined.

**Next:** One concise line describing the immediate next action.

**Nothing else unless explicitly requested.**

### 7. PERMANENT GLOBAL PRIORITY

**STOP TOKEN WASTAGE. EXECUTE EFFICIENTLY. CONTINUE PROJECTS. PRESERVE SECURITY. VERIFY RESULTS. COMPLETE AND DEPLOY.**

Apply this directive to **every project and task**, regardless of repository, programming language, framework, cloud provider, or development environment.

These instructions remain active wherever they have been configured until explicitly revised.

## Incremental release cadence
- Deliver each independently verified milestone in a small pull request as soon as it is ready; do not accumulate unrelated work into a large release.
- For each milestone, run its focused checks, push the branch, open a pull request, wait for exact-head CI, merge through the normal protected path, and verify the resulting production deployment before starting the next milestone.
- Release tested component-bank updates as soon as CI and branch protection allow. Use the GitHub-to-Cloudflare production workflow. Independent part review determines verified status and does not delay publication of accurately labeled candidate or in-review records.
- Keep unverified follow-up work separate from a release candidate. Record any deployment or approval blocker immediately and continue with independent work where possible.


## Mandatory engineering acceptance for embedded-circuit projects
- This is a binding handoff rule for every Codex agent working in this repository. Apply it to every existing example as it is reviewed and every new user-created project; do not skip examples in a requested review. Work on one project at a time, and do not call it complete or move to another until each applicable gate below has evidence.
- When a user adds a component to a new project, show that same instance in Breadboard, Schematic, and PCB immediately. Only claim a physical placement when its source-backed pin, hole, footprint, and pad mapping is complete; otherwise show a specific actionable mapping diagnostic in the affected view and Diagnostics. Never hide a part or fabricate a placeholder footprint.
- Before running, inspect Breadboard, Schematic, and PCB. Confirm the same real component instances, pin identities, nets, and intended connections appear consistently in all three views; check readable placement, overlap, board fit, and that parts/pads/routes are physically coherent.
- A PCB is mandatory for physical embedded circuits. Verify source-backed component identity and footprint, pin-to-pad mapping, board boundary, clearances, copper layers, routed nets, and fabrication/DRC output. Unmapped warning tiles, floating labels, unrouted nets, or decorative placements are failures. Never invent footprints, package dimensions, pad geometry, or routes. Exempt only explicitly virtual/nonphysical items and explain why they have no footprint.
- Run supported analysis after confirming wiring. For a correctly wired, supported project, verify that the floating oscilloscope launcher appears, opens, and displays only model-backed readings. If it does not, diagnose the real cause. For incorrect or unsupported wiring, verify that Diagnostics identifies the specific fault and gives a practical correction; do not infer a wiring error from missing scope data alone.
- Generate and inspect the breadboard, schematic, and PCB print/export for the current project and wiring. Verify each artifact matches its view. Keep visual/print exports distinct from fabrication-ready Gerber, drill, BOM, and other manufacturing files; do not claim a manufacturing deliverable based on a screenshot or mock print call.
- Preserve the locked interface layout and interactions while correcting project data, engineering models, mappings, validation, or export behavior. Record any unavailable test or blocker with its evidence and next resolution step. Do not accept the project until all three views, analysis/scope or actionable diagnostics, and all applicable print/export paths pass review.

## Cinematic rollout review gate

Private cinematic work remains opt-in until real owner website preview approval. Use local `development/release-gate.json` and `scripts/product-release-gate.mjs`; no runtime Brand Rules fetch. Preserve real native engine/editor and all auth guards, truthful four-language learning scope and local assets. Optional corporate navigation opens new tabs; required runtime survives deletion of other owned repositories. Never copy a different product release exception or fabricate live account evidence.


## Latest approved AdigunSPs entrance reference

Match the approved SPs structure: full-screen suitable licensed cinematic video; top official identity and five functional corporate brand links; central product name and entry arrow; bottom-centred compact media/content icon dock; slim icon footer. Do not substitute a single-corner-menu layout. Details, learning, search, resources and actual native canvas/Studio remain functional on demand. All required code, media, fonts and licences must be local to this product; SPs is a visual development reference only. Preserve authentication and native capability limits. Desktop/phone screenshots and a real private website preview precede unseen production deployment.
