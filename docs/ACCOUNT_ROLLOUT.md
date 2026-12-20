# Account rollout · first ownership milestone

Status: bounded device-ownership release candidate, **not a completed account rollout or live privacy certification**. Owner authorised the 24-product account proposal on 20 December 2026. This implements only Simulator's device ownership / account-switch milestone; other repositories are unchanged. `hallo/account-login-proposal` is read-only design reference, never a runtime dependency.

## Corrected

- Browser saves and Recent databases are scoped by product and stable user ID. Legacy unscoped copies remain guest/unclaimed device data; they are neither deleted nor silently assigned to a member.
- Changing identity stores the previous owner's working draft under that owner's device namespace, then resets the actual native project, history, simulation, selections, controls and pending loads. The next account starts blank. Own drafts are reopened explicitly; guest/legacy drafts require an explicit import confirmation, with no automatic cloud save.
- Browser storage denial retains the previous owner's draft in this tab's memory and reports that it will not survive tab closure. It never presents that draft to the next owner. Device separation does not encrypt data against people with the same OS/browser profile.
- Delayed Recent list/get/delete operations cannot populate the next account's UI or install its project. Cloud manager already guarded session generations; old save/project/delete names and messages are now cleared too.
- Unsaved-work cancellation is respected before sign-out. Account popup close/reopen keeps the current code challenge without requesting another code. Actual current account identity remains in the compact sticky header; Close stays reachable on short/mobile screens.

## Evidence

- Original full `npm test`: **933 passed, 0 failed** at this milestone's first full run. Two subsequently added adversarial tests and final UI identity changes were verified in focused runs rather than claiming the original count includes them.
- Final scope/UI/Recent/project/cloud UI focused run: **32 passed**. Later sticky-identity UI/scope check: **10 passed**. Existing auth/cloud/i18n/Worker focused checks: **22 passed**. `npm run check` passed.
- Headless Chromium exercised the actual native app and genuine save/import/reset controls with explicitly synthetic provider HTTP fixtures: seeded legacy first boot remains blank; guest example/save → A sign-in blank → explicit guest import/save → sign-out → B sign-in blank/no own draft → A sign-in/explicit own-draft reopen. No page errors, no extra begin request from closing/reopening a code step. This is **not** a real provider or two-real-account cloud authorisation test.
- Account bounds/Close checked at 320×568, 568×320 and 1440×1000. [Signed-in phone](../development/account-rollout-preview/mobile-signed-in.png), [sign-in](../development/account-rollout-preview/sign-in.png), [create](../development/account-rollout-preview/create-account.png), [code](../development/account-rollout-preview/email-code.png). Synthetic identities only; captures are review material, not proof of deployed accounts.

## Still required before full completion / production release

1. The owner renewed explicit progressive merge/deploy authority on 20 December: “every one should deploy and merge ans make live”. A fresh exact-source account-device release record documents this narrow authority; it does not pretend the owner inspected this new account UI or certify pending privacy/profile gates. Original entrance preview approval is historical context only.
2. Coordinated real registration, fresh sign-in OTP, recovery/session restore and mail timing. Two controlled identities are available via the owner, but passwords/codes/tokens must stay outside chat/logs. No real mail was sent during this milestone.
3. Two real accounts must prove cloud list/read/create/update/delete and object isolation, including direct IDs. Current source RLS is not proof of deployed schema behaviour.
4. Provider Retry-After delays are shown only when supplied. No guessed cooldown or automatic resend. Expiry and resend flows still require hosted confirmation.
5. Root has now provisioned the reviewed profile/avatar database candidate (see `development/profile-provisioning-receipt.json`). The candidate UI remains OFF pending actual acceptance; the currently live core account experience has not gained a working profile editor merely because its tables exist.
6. Existing native project/storage round trips and accessibility checks after any later changes; exact-head CI and normal publisher; verify actual live source. No deployment claim until all relevant gates pass.

No existing save is deleted, no draft is automatically uploaded, and no other account's draft is automatically adopted. An explicit guest import is an explicit local copy into the current working canvas; it remains unsaved until the learner chooses a real save destination.

## 20 December 2026: named Save and shared-computer standard

Adopts [HB account-and-saving standard v1](https://github.com/HephzibahBehulahHQ/HephzibahBehulahHQ-Brand-Rules/blob/41f8dcc/global-accounts-and-trials/account-and-saving-standard.md) as a development reference, never a runtime dependency. The focused candidate adds explicit native project naming and device/cloud/download destinations, identity-preserving rename, explicit separate-copy identity, durable acknowledgements, stale-operation fencing, and continuity-bound guest recovery. Historical unassigned guest records remain quarantined without deletion or arbitrary import. Browser downloads truthfully report a request rather than guaranteed disk persistence. Real provider two-account/direct-ID server checks remain pending owner private verification; controlled-provider browser checks do not certify hosted privacy. Profile provisioning is separately reviewed and its feature flag remains off.

### Guest document continuity hardening

Every new document now creates a fresh guest nonce; copied sessionStorage does not establish ownership. This prevents duplicated pre-sign-in tabs from sharing guest saved-project, Recent or recovery namespaces. Reloaded guest documents cannot automatically reopen earlier anonymous work: prior bytes remain quarantined, never deleted or assigned to another user. Download a native file before leaving, or explicitly import the current document draft into its first verified account. Verified member saved/recovery namespaces and current-document guest import remain intact. This is browser application isolation, not encryption against browser-profile or operating-system inspection. Real controlled-account hosted privacy acceptance remains pending.

### Explicit computer-file location

Save destinations distinguish **Save in this browser** (browser storage), private cloud, and **Save on this device…** (a secure supported system Save As picker). Where the system picker is unavailable, the native-file destination says **Download a file** and explains the browser setting for asking where to save. The picker is invoked directly in the submit user gesture; cancellation or failure never silently falls back to a download. Native filename, metadata and identity are preserved; choosing a file destination makes no extra manual browser/cloud save. All four locales carry these labels and explanations.

## Guest circuit consent on sign-in

Before signing in, tick the optional import box to offer this page’s guest circuit to the account you are verifying. Import still asks for confirmation. A successful sign-in on another tab, session restoration or signing in without that choice cannot claim the guest circuit. Closing the dialog, switching modes, a failed code or a ten-minute timeout cancels consent. Save a computer file before leaving the guest workspace if you need a lasting copy. The offer exists only in this tab until import or reload. No copy is written into account storage before confirmation.

## Sign-out when the network is unavailable

Sign-out locks the local workspace immediately. A random denial marker and a peer notification prevent a cached session from reopening the previous account after refresh. The marker contains no user, project or credential data. A fresh verified sign-in clears the denial. If server sign-out cannot be confirmed, the account panel states this explicitly. Closing the tab does not prove remote revocation.

Local verification used two Chromium tabs with controlled provider failures, normal storage and a simulated quota failure. These tests do not establish hosted provider revocation or two-account cloud authorization.
