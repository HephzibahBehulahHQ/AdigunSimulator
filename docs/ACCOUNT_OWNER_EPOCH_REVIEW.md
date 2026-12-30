# Captured verified owner and session epoch — candidate

This is an unshipped account safety candidate, not a hosted two-account acceptance receipt.

## Observed defect

At c6502cb the account publisher combined the cached SDK user A with an unpinned shared-client boolean verification request. A controlled actor change to B before its queued SDK event allowed B's boolean result to publish A and select `adigun-simulator.project.user:A.v1`. The reproduction used the actual account and namespace modules with isolated in-memory identities; it did not read hosted owner projects.

## Candidate changes

- Add an authenticated-only read-only `public.adigun_simulator_session_info()` RPC. It derives UID and session epoch from the actual caller, verified product row, confirmed nonanonymous Auth user, live Auth session and JWT expiry. It changes no published sessions or existing helpers.
- Read that metadata with the opening captured bearer over a stateless HTTP request. Never verify through the mutable shared SDK or call its `getUser(oldJWT)` cleanup path.
- Refuse mismatched actual UID, a changed current SDK bearer/UID, stale generation and elapsed monotonic server deadline. Publish the authoritative epoch and lock at its deadline.
- Invalidate device callbacks on the same UID's new epoch. Preserve existing denial cookie/storage/trial-marker behavior, guest consent and quarantined previous guest documents.
- Capture a nonpersisting fixed-bearer client and UID/epoch for every cloud operation. Discard its result if the owner/epoch/SDK context changed; never issue its request through a newer actor's shared SDK client.

## Local verification

59 focused tests passed across account lifecycle, proof races, owner-scoped device data and cloud operations. Tests include A→B before SDK event delivery, same UID/new epoch, late authoritative response after logout, elapsed deadline before timer delivery, captured cloud client and same-owner fresh-epoch result refusal. The isolated PGlite metadata fixture passed role, UID/session mismatch, expiry, unconfirmed/anonymous user, revoked-row and other-owner checks. No hosted writes, emails or actual owner session tests were performed.

The legacy lifecycle unit cases inject an explicit authoritative proof fixture; actual captured HTTP proof validation has separate maintained tests.

## Release blockers / remaining checks

The new SQL has not been applied by this agent. Parent review and provider discovery must precede any installation; do not replay an equivalent existing function. Full native/required CI and real same-browser owner A/B acceptance remain pending. The current live implementation is unchanged. No dated release authorization or release gate has been modified.
