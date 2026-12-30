# Independent profile/avatar candidate · provisioned, acceptance pending

This separate follow-up prepares real product-owned profile services. It is **disabled by default** (`ACCOUNT_PROFILE_ENABLED=false`) and is not part of PR1100's live device-ownership correction. Root applied the reviewed profile migration to `vnckoocsookbaqalybje` after read-only preflight passed. This agent did not replay it. Controls remain off until actual acceptance succeeds.

## Candidate implementation

- `public.adigun_simulator_profiles`: stable user primary key, bounded display name, owner-prefixed avatar path and server timestamp. RLS requires the current authenticated stable user and this product's already verified session.
- Private `adigun-simulator-avatars` bucket, 2 MiB limit, PNG/JPEG/WebP MIME allowlist. Object policies restrict current-user paths and verified product sessions. Restrictive member/anonymous policies protect this bucket even if another product has a broad permissive storage policy; they grant no access to other buckets.
- Real SDK profile read/upsert, explicit private upload and authenticated image download with a temporary local preview. No generic provider metadata is overwritten. File type/size/header checks are applied; browser UI also decodes images before preview. This is not server-side antivirus/content certification.
- Compact separate profile step inside the existing native account dialog, four interface locales, real pending/saved/unavailable states, explicit submit. Stale responses, chosen files and preview URLs are discarded on account change/close. No synthetic saved account or image is presented.
- An account switch during file validation/upload cannot write the previous user's profile into the next user's record; stable IDs remain explicit in RLS-constrained requests.

## Provisioning receipt and remaining gate

Root reports that migration `adigun_simulator_private_profiles` applied the exact reviewed SQL SHA256 `3ea186be896eb29b82735f3478a5d562d67c16b5620a3b21ab57a69087b0dad5`. Post-verification found profile RLS enabled, anonymous SELECT denied, the new private PNG/JPEG/WebP bucket limited to 2 MiB, and both restrictive Storage policies present. Existing Auth and customer data were not changed. This records root’s provisioning receipt, not a claim that real profile or Storage HTTP acceptance has passed. **Do not replay the collision-aborting migration or treat post-install preflight failure as a reason to reset anything.**

Read [the live two-account acceptance guide](ACCOUNT_REAL_ACCEPTANCE.md).

1. Root reviews the **single new candidate migration** on the exact runtime project `vnckoocsookbaqalybje`, using `supabase/profile-preflight.sql` (read-only) to verify account/Storage prerequisites, RLS and namespace absence. The transaction aborts if its table/bucket already exists or verified-session prerequisite is absent. Never blanket-push migrations or change another product/Admin object.
2. Validate real SQL/Storage policy behaviour with two controlled verified accounts and anonymous requests: own read/write/upload/authenticated preview succeeds; cross-user direct rows/object paths fail. Test existing other-product storage before/after; this candidate must not broaden or break their access.
3. Test missing profile setup, rejected file, provider/storage failure, name-only edit preserving avatar, image replacement, account switching during requests, sign-out cleanup and keyboard/mobile behaviour on the actual native app.
4. Review storage lifecycle: failed/interrupted uploads can leave private orphan objects; replaced objects are not automatically garbage-collected by this candidate. Define a scoped cleanup job/quota policy before enabling broad uploads. The client revokes the temporary preview URL when the dialog closes or the owner changes. It requests no signed image URL.
5. Only after these checks may root enable the feature flag and prepare a fresh exact-source owner-authorised release. Do not copy PR1100's narrow device-ownership release record as profile approval or certify backend privacy using unit mocks.

The existing product repository has no Supabase migration deployment workflow or provider credentials in this environment. Provisioning is a separate, root-coordinated operation. Existing shared provider infrastructure does not imply shared repository/runtime dependency.

## Tests

Eleven service checks cover owned paths, durable acknowledgement, rejected names/files, switched-account validation/upload races, missing-provider denial and the default-disabled gate. Five UI checks cover setup gating, honest save states, delayed foreign-account profile response and temporary URL cleanup after close or owner change. Additional original account/scope tests remain green. These are controlled local fixtures, **not two real accounts or a deployed database acceptance result**.

Actual PostgreSQL 16 isolated-container validation (`python scripts/test-account-profile-sql.py`) also passes: own profile/avatar, cross-user direct IDs and writes, anonymous/unverified/revoked access, broad-existing-policy containment, other-bucket preservation, server timestamps, path constraint and repeated migration/preflight collision protection. It uses the actual baseline and new migrations with locally modelled provider auth/Storage schemas. No network, public ports, host mounts or real provider accounts are involved; the disposable container is stopped/removed. This validates PostgreSQL policies, **not production Storage HTTP, real email or the shared provider configuration**.
