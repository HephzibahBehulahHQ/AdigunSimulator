# Live Simulator acceptance · two owner-controlled accounts

**Current live core:** https://adigunsimulator.hephzibahbehulah.com/#studio (device-ownership fix PR1100). **Profile candidate:** PR1101; feature flag remains OFF. Root has provisioned its reviewed database/bucket; do not replay the migration.

Use the two email addresses already confirmed privately by the owner. Enter passwords and email codes **only in the real product’s account window**, never chat, logs, screenshots or a test document. Share only success/error text and safe request timing. Do not send repeated codes to manufacture load or change rate limits.

## Short owner journey with the supplied native fixture

Root’s precheck for this acceptance run found A already registered but without an active product session, and B not yet registered. If B has since completed registration, use Sign in rather than creating it again.

Download [HB Account Test A](../development/account-rollout-preview/hb-account-test-a.adigun.json). It is the existing DC-divider example with a fresh document ID and the title **HB Account Test A**. Its four components/three nets validate; the bounded analytical model gives 6 V output from 9 V at 3 mA. Only the ID/title changed; no account or credential data is present.

1. Open the live Studio. **A already has a Simulator account:** Account → Sign in → enter A’s password and email code privately.
2. Save existing work if needed. **File → Open** the downloaded JSON. Confirm the canvas title is **HB Account Test A**.
3. Account → **Save current project to cloud** → confirm **Save project to cloud**. Wait for the real saved acknowledgement. In **Manage cloud projects**, reopen the same test project and check its title/components.
4. If root needs concurrent sessions for the rollback test, keep this A session open and establish B in a separate browser context first.
5. For the same-browser check, sign out A after preserving work. **B is new:** Create account → verify registration code → Sign in → fresh sign-in code. Enter credentials/codes only on the real website.
6. B’s **Manage cloud projects** must not show **HB Account Test A**. B’s native canvas must not automatically contain A’s project. Report only the result/error, never a password or code.

A successful absent-list check alone is not full direct-ID authorisation proof; root performs the separate owner-scoped server checks below. Keep the fixture identifiable so only test work is cleaned up.

## What can be verified before profile is enabled

Existing real registration/sign-in/recovery, session restore, native device saves/downloads, cloud project saves/list/reopen/delete and same-browser account isolation are independent of the new profile flag. No profile/image claim follows from these checks.

### 1. Establish two genuine sessions

1. Open the live Studio in two separate browser profiles/contexts, one for account A and one for B. Use fresh test projects, preserving existing work first.
2. Open the account icon. If this particular product account already exists, use **Sign in**, enter its credentials, request one code and verify it there. Use **Create account** only if a new Simulator registration is genuinely needed. Registration verification must report registration success; then use Sign in with a fresh code. Do not call an existing sign-in a registration test.
3. Confirm each account window identifies its correct email. Keep both sessions signed in for the root-only database check. No code, password, bearer token or cookie needs to be shared with root/chat for that check.
4. If a limit/outage appears, stop requesting codes and report the exact safe message and time. Honour a real retry time if supplied; do not invent a wait duration. A missing valid session is a missing prerequisite, not permission to insert or forge one.

### 2. Create disposable native cloud fixtures safely

For each account separately:

1. Use **File → New Project**, resolving any unsaved-work prompt deliberately. This creates a fresh native document ID. Do not reuse a bundled example ID or an existing work project: cloud saving the same ID can update an earlier saved document.
2. Place one real starter component (for example a resistor) on the native canvas. This is a storage test draft, not a claimed complete circuit or simulation result.
3. In **Properties → Project**, give it a recognisable test-only name, such as `Simulator acceptance A <date>` or `Simulator acceptance B <date>`.
4. Use **Save** for the device copy. Open the account window → **Save current project to cloud** → confirm the explicit upload. A success message must follow actual acknowledgement.
5. Open **Manage cloud projects**. Its list must show this account’s test fixture, and not the other account’s fixture. Open it and confirm the same native component/name returns. A screenshot-only match is not a full native JSON round trip; also download the native file using File → Save as file and compare the reopened project.
6. Reload. The application intentionally boots with a blank canvas; a valid session should restore without another email request. Explicitly open the account’s saved device/cloud document. Report any fresh-code request on every page load.

If the cloud account is already at its project limit, report that prerequisite and choose a different owner-approved test fixture. Do not delete real work to make room.

### 3. Check same-browser A → B → A separation

After root completes checks requiring both concurrent sessions:

1. In A’s context, preserve or download unsaved work and Sign out. Cancelling an unsaved-work prompt must keep the account and project active.
2. Sign in as B in that **same context**. The canvas must start blank; A’s device Recent/draft and cloud project list must not automatically appear. B can explicitly open only B’s saved device/cloud work through normal account controls.
3. Sign out B, sign in A and explicitly reopen A’s own device draft/save. A’s previous work must remain available.
4. Guest/legacy device import requires an explicit confirmation; it must not automatically upload or silently adopt the draft. Downloads remain ordinary files on the computer after sign-out; intentionally selecting an OS file is different from automatic cloud visibility. Device namespaces do not encrypt against someone with the same OS/browser profile.

The UI list check does **not** prove direct-ID server authorisation. Root must separately verify actual A/B cloud list/read/write/delete isolation using only these known owner-controlled fixtures. No unknown users/projects and no privileged key in the browser. Clean up only the explicitly named disposable cloud fixtures, using the owner’s own UI after verification.

## Profile gate, still pending

Root may run the optional `tests/account-profile-existing-session-rollback.sql` after setting its two owner emails privately in the same SQL session. It uses only existing permanent accounts and verified sessions, reports missing prerequisites and rolls profile test changes back. It does not create Auth users/sessions or write Storage metadata.

Before enabling the profile flag, separately verify real client/profile CRUD, image upload through the Storage API, authenticated image access, cross-account object denial, account-switch cleanup and storage lifecycle/quota behaviour. Never manually insert `storage.objects` rows to pretend an upload worked. Confirm the temporary local image URL is revoked when the account changes or the dialog closes.

The optional SQL result is database policy evidence only; it is not proof of email delivery, transport-level sign-in, Storage upload bytes or complete production privacy.
