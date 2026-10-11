# Implementation checklist

### College-scoped Tribes — 2026-10-11
- [x] Define the open Tribe lifecycle, college scope, ownership, archive, membership-count, blocking-display and preview policy in `docs/architecture/TRIBES.md` and update the API/data/security contracts before implementation
- [x] Add emulator-only trusted create/list/detail/join/leave/list-my/archive operations with Auth-derived identity, approved completed-student checks, college isolation, input/cursor validation, idempotency and transaction-safe membership/count/archive behavior
- [x] Keep Tribe/member documents client-inaccessible; Firestore emulator tests deny signed-out and approved-owner direct get/list/write (rules 9/9); rules were not deployed
- [x] Connect the existing Tribes tab and Settings entry to trusted browsing, creation, detail and membership controls; keep preview data separate, development unavailable without fallback, and connected conversations/plans unavailable
- [x] Clear Tribe list/create/detail state and ignore stale responses on account, college, role, environment and route changes; retain safe error/Retry, empty, duplicate-tap and confirmation states
- [x] Test trusted backend authorization, validation, idempotency, membership revocation/count cleanup, owner-leave denial, archive/join races and 23-row pagination on `demo-vibecheck-local` (1/1 suite); run existing blocking, connections, Discover and DNA backend regressions (10/10)
- [x] Run connected two-account browser flow: trusted directory + approved setup, injected list/create failure and Retry, create/owner membership, second student browse/join, refresh, account switch/logout, leave, archive cancel/confirm, direct-link denial, active-detail no-sample-content assertion, and Axe on list/detail
- [x] Run typecheck, navigation (13/13), auth-routing (11/11), Firebase config (6/6), fresh emulator-mode web export (691 modules), and Firestore rules tests (9/9) without restarting/clearing shared emulators
- [x] Add and run a source-level mode-isolation check: preview-only local rooms, connected messages/plans unavailable, trusted client service emulator-only, and no Settings sample fallback
- [ ] Update and rerun the legacy preview Tribe browser harness: current run timed out at its initial “Explore existing UI” locator before Tribe assertions; do not count it as a preview pass
- [ ] Native phone testing, real Google sign-in/native session persistence and cloud service rollout/verification

### Student blocking and unblocking — 2026-10-11
- [x] Define the blocker-owned private record, lifecycle, access policy, unblock behavior for ineligible targets, no-restoration rule, and limits on previously downloaded content in the connection/DNA/security/data/API contracts
- [x] Add emulator-only `blockStudent`, `listBlockedStudents` and `unblockStudent` callables with Auth-derived identity, same-college approved/completed student checks, input validation, duplicate-safe operations and owner-scoped list/unblock
- [x] Atomically remove pending/accepted canonical pair records on block; check both directions in connection request/decision/list, Discover list/detail and peer shared-DNA operations; keep client block writes and direct block-record reads denied
- [x] Make Firestore college-audience shared-DNA rules check both block directions without changing canonical owner-answer access; leave connection-audience projections callable-only
- [x] Connect the existing Discover detail confirmation and Profile → Settings → Safety list/unblock controls; preserve preview behavior and show unavailable in development mode without sample fallback
- [x] Test authorization, private records, both directions, idempotency, filtered pagination, ineligible-target unblock, no restored consent, and concurrent block/request, block/accept and block/share on `demo-vibecheck-local` (blocking 1/1; Firestore rules 8/8)
- [x] Run existing backend connection (3/3), DNA (5/5), Discover (1/1), and connected browser Discover, connections, DNA-sharing and two-account blocking suites
- [x] Run typecheck, navigation (13/13), auth routing (11/11), Firebase configuration (6/6), DNA catalogue (7/7), fresh emulator-mode web export (689 modules), syntax checks and `git diff --check`
- [ ] Native phone verification and real Google sign-in/session persistence
- [ ] Cloud rollout and cloud verification; local rules have not been deployed


### Student connections — 2026-10-10
- [x] Document canonical pair identity and atomic request/accept/decline/cancel/remove transitions before implementation
- [x] Implement emulator-only trusted callables with approved-student, completed-onboarding and same-college checks on every operation/read
- [x] Keep relationship records client-inaccessible; verify participant and unrelated read denial plus client write denial in Firestore emulator tests (7/7)
- [x] Cover duplicate/reversed requests, recipient-only decisions, sender-only cancellation, concurrent decisions, removal, revocation and public-field allowlisting in backend emulator tests (3/3)
- [x] Connect existing request/friends UI with retryable errors, refresh-on-focus, stale-response protection and account-scope cleanup; keep preview isolated and development fallback disabled
- [x] Run two-account connected browser journey: request, accept/decline, cancel, remove, refresh, account switch, failure/Retry and Axe on request/friend screens
- [x] Run existing preview connection browser checks; run typecheck, navigation (13/13), auth routing (11/11), Firebase config (6/6), Discover backend regression (1/1), and fresh emulator-mode web export
- [ ] Standalone legacy Discover preview browser suite: pending; Playwright Chromium executable unavailable in this environment
- [ ] Native phone, real Google sign-in and cloud integration/verification
### Direct public profile policy reconciliation — 2026-10-10

- [x] Audit direct profile readers/writers, onboarding restoration and VP dependencies; confirm connected peer reads use the Discover callables and no VP backend reader exists
- [x] Restrict direct `publicProfiles` access to approved-student owner `get`; deny all peer gets and list/query reads while preserving owner `studentOnboarding` restoration during incomplete intro setup
- [x] Remove the unused client public-profile writer; all profile creation/editing remains behind the trusted username-reservation transaction
- [x] Document the stored public writer field set and the Firestore no-field-projection limitation; the reused emulator had no existing public profile documents at read-only inspection time
- [x] Add safe rules tests with unique synthetic fixtures and targeted cleanup (no `clearFirestore`); cover signed-out, pending, rejected, revoked/missing, VP, incomplete and approved viewers, owner setup restoration, eligible/ineligible and cross-college peers, get/list/query behavior, denied writes/roles and private-data isolation
- [x] Run Firestore rules tests against the running `demo-vibecheck-local` emulator: 7/7 passed; no emulator processes were restarted or data-wide clears performed
- [x] Run backend Discover regression against `demo-vibecheck-local`: 1/1 passed
- [x] Run connected Discover browser harness against `demo-vibecheck-local`: passed pagination/deduplication across 41 eligible profiles, empty filtered cursor page, Retry, stale response/navigation/account-switch handling, logout reset, membership revocation denial and list/detail Axe
- [x] Run typecheck, navigation (13/13), auth-routing (11/11), Firebase config (6/6), and fresh emulator-mode web export with `--clear` (687 modules); inspected bundle to confirm demo project and absence of the development project ID
- [ ] Legacy profile/onboarding screenshot suites (`test:ui`, `test:onboarding`) not executed: their Playwright-managed Chromium binary is not installed; existing QA screenshots were preserved. Owner setup/access behavior was checked by the emulator rules suite and auth-routing regressions.
- [x] Update security/data contracts; no Firestore rules or Functions deployment, cloud write, billing, dependency change, native verification or cloud verification

### Connected Discover screens — 2026-10-05

- [x] Keep preview sample people/actions isolated; development mode does not fall back to preview or emulator data
- [x] Connect emulator list/detail screens to the authenticated selected college and trusted callables with loading, empty, retry, refresh, cursor pagination, deduplication and stale-request guards
- [x] Render only backend public fields and keep connected DNA, contacts, scores, matching, requests and messaging unavailable
- [x] Run typecheck, fresh web export (687 modules), navigation (12/12), auth-routing (11/11) and Firebase configuration (6/6)
- [x] Record user-reported manual phone-browser verification of connected list, student detail, Back, username search and refresh; this is not independent automated or native verification
- [x] Diagnose Functions startup: Node 22.17.1 with npm metadata offline loaded all 15 definitions on isolated `demo-vibecheck-local`; `listCollegeDirectory`, `listDiscoverStudents` and `getDiscoverStudent` initialized, and an authenticated synthetic directory request returned HTTP 200. A Node 24.13.0 comparison with npm metadata offline also loaded all definitions, so the host/runtime mismatch is a warning rather than the demonstrated blocker. Existing 9099/8080/5001 processes/data were preserved.
- [x] Add a focused web `main` landmark to the shared Frame and a named `Student navigation` landmark around the existing tab bar; inactive routes do not receive the main role and native tab behavior/order/labels are unchanged.
- [x] After the landmark fix, typecheck passed, navigation checks passed 13/13, and fresh emulator-mode `npm run export:web -- --clear` passed (687 modules).
- [x] Existing `demo-vibecheck-local` callable path was exercised by the user's completed connected browser run; the existing emulator stack was reused without restart or data clearing.
- [x] Earlier user-executed browser run reported: “Connected Discover browser checks passed (View Browser Student 5's profile).” Its then-existing assertions covered authentication, trusted college selection, request failure/Retry, list/detail/Back, search, reload, list Axe and logout. This remains labeled as user-reported, not native or cloud verification.
- [x] Expanded `npm run test:discover-connected-browser` passed against the running `demo-vibecheck-local` emulators with isolated synthetic fixtures and cleanup. It asserted 41 eligible students over four cursor pages, exact result coverage with no duplicates/missing usernames, an empty filtered backend page with a next cursor and a still-working Load more action, retry after injected failure, detail/Back, Axe on list and detail, delayed detail response discarded after Back, delayed old list response discarded after browser refresh, delayed account-one response unable to overwrite account two after logout/sign-in, and membership deletion closing student access plus list/detail callable `PERMISSION_DENIED`. Emulator processes were reused without restart or clear; no cloud data was written.
- [x] Run `npm run typecheck`, `npm run test:navigation` (13/13), `npm run test:auth-routing` (11/11), `npm run test:firebase-config` (6/6), `node --check tests/discovery-connected-browser.cjs`, and the backend `discovery-emulator.test.mjs` (1/1 using Node 22 non-isolated test mode).
- [x] The existing fresh emulator-mode web export was reused because app source did not change; bundle inspection confirmed the demo project and absence of the real development project ID.
- [x] Add and syntax-check `tests/discovery-connected-browser.cjs` plus `test:discover-connected-browser`; the browser run completed after using the permitted elevated process-launch path. The harness now starts its isolated static preview server in-process.
- [x] Fix harness setup to select the trusted synthetic college through the real accessible picker and seed a schema-valid completed profile/intro fixture; retain the Profile-tab guard
- [x] Diagnose setup parser failure: corrected the fixture username to the required lowercase-letter format and added preflight record consistency checks
- [x] Replace `networkidle` reload waits with DOM-ready plus settled Discover assertions; consume/remove the injected failure route before Retry and refresh and record sanitized callable statuses
- [x] Use an explicit Playwright browser context for Axe scans while preserving the 390×844 viewport, request interception and fixture cleanup
Manual rerun from `apps/mobile` (requires Auth 9099, Firestore 8080 and Functions 5001 already running for `demo-vibecheck-local`, plus installed Google Chrome): `$env:GCLOUD_PROJECT='demo-vibecheck-local'; $env:FIRESTORE_EMULATOR_HOST='127.0.0.1:8080'; $env:FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9099'; $env:CHROMIUM_PATH='C:\Program Files\Google\Chrome\Application\chrome.exe'; npm run test:discover-connected-browser`. Re-export with `npm run export:web -- --clear` only after app source changes, setting emulator mode/project/host and placeholder client config from `.env.example` first.

### Discover backend hardening — 2026-10-05

- [x] Add isolated emulator-only callable tests for eligibility denial, college isolation, exclusion rules, revocation races, stable pagination, malformed/invalid input and public-field allowlisting; correct the revoked fixture to use a non-approved membership
- [x] Enforce and test explicit demo-project/emulator-only operation; no cloud fallback or fixture writes outside the local test scope
- [x] Run syntax, typecheck, web export, navigation, auth-routing, Firebase configuration and domain policy regressions
- [x] User-reported rerun of `node --test backend/functions/test/discovery-emulator.test.mjs` against `demo-vibecheck-local`: 1 test passed, 0 failed (manual terminal verification; not independently observed by Codex)
- [x] Direct `publicProfiles` rule reviewed and narrowed in the 10 October reconciliation section above; direct peers/list queries are denied and peer reads use trusted eligibility-checked Discover callables
Complete one milestone before broad migration. Every item needs success, invalid input, denied permission, loading/error/offline handling and appropriate tests.

## 0 — Repository and preview
- [x] Package all recovered source, contracts and artwork; feature directory relocation
- [x] Generate page/navigation/source inventories and 629 UI callback bindings
- [x] Typecheck, browser export, strict UI audit, 14 UI suites, Clubs checks and 10 domain tests
- [x] 2026-10-02 recheck: `npm ci` installed 540 locked packages; `npm run typecheck` passed; `npm run build:web` passed (593 modules, `apps/mobile/dist`)
- [x] 2026-10-02 route inventory confirmed: 158 exported screen symbols; Expo LAN preview started at `exp://172.17.175.73:8081`
- [x] 2026-10-02 `npx expo-doctor` ran: 16/18 checks passed; config schema check timed out contacting Expo API; package check reports TypeScript and `@types/react` mismatches (details in STATUS.md)
- [ ] Reconcile any newer Notion-only files with this snapshot
- [x] Restore Clubs Coming soon page + student/VP entries
- [x] Validate using installed Node 24.13.0 LTS and declare Expo-compatible Node engines; the default shell still resolves to Node 20.18.0 until nvm is switched
- [x] Align Expo image-picker manifest with the preserved SDK 57 lock entry (`~57.0.20`); Expo SDK remains unchanged
- [x] Align TypeScript to `~6.0.3`, `@types/react` to `~19.2.4`, and use Expo Doctor 1.20.4; 20/21 checks passed, with only the Expo config schema request blocked by TLS/network access
- [x] Rerun Expo Doctor after dynamic config integration: 21/21 checks passed; `expo install --check` offline warning remains informational only
- [x] Recheck `npm audit --offline`: 0 findings in `apps/mobile`
- [x] Online `npm audit` after non-force fixes: 26 affected package records (11 moderate, 15 high, 0 critical); `npm audit --omit=dev`: 17 (8 moderate, 9 high). Paths and compatible remediation are documented in STATUS.md.
- [x] Audit dry run confirmed remaining automatic remediations require downgrading Expo 57 to 44.0.6, Firebase 12 to 9.14.0 or Firebase CLI 15 to 14.23.0; no `--force` or downgrade used.
- [ ] Phone development build and real-device animation/keyboard test
- [ ] GitHub private repo, branch protection and CI run

## Navigation Phase 1 — Consistent student navigation
- [x] Add the shared five-tab shell in fixed Home / Discover / Tribes / Chats / Profile order
- [x] Give each tab its own route stack and map contextual shortcuts to their owning tab
- [x] Remove duplicate tab/menu variants from Profile, Discover, Duel, Settings, and Home
- [x] Add Profile menu destinations for Settings and privacy, Help and support, and About; gate onboarding preview under About to development builds
- [x] Keep Clubs Coming soon under Home and make the Chats placeholder explicit about missing live delivery/encryption
- [x] Add route ownership, menu, Back, hidden-tab, and root separation checks (`npm --prefix apps/mobile run test:navigation`, 9/9)
- [x] Typecheck and export web after navigation changes
- [x] Profile card spacing/wrapping and single canonical Duel entry; typecheck and web export passed; navigation checks 10/10
- [ ] Verify menu/Back behavior and safe-area spacing on an Android or iPhone device

## Phase 2 — Student college Home feed
- [x] Implement feed header, compact welcome illustration, announcement, poll, plans, Tribe activity and Clubs card
- [x] Add Home-owned announcement detail and connect plan/Tribe cards to existing detail routes
- [x] Cover local poll active/voted/closed behavior and feed route ownership
- [x] Run typecheck, web export, navigation and poll behavior checks
- [ ] Verify college branding fallback, compact artwork, safe areas and reduced motion on a real phone (pending)

## 1 — Authentication and data foundation
- [ ] Dev/staging/prod projects and region decision
- [x] Firebase Auth session listener, native AsyncStorage persistence adapter, provider sign-out and existing-screen route gate; real device restore pending
- [x] Public/private profile, private-user and membership schema/service split; connect actual onboarding/profile writes after trusted college service exists
- [x] Deny-by-default scoped rules passed local emulator allow/deny tests; review before any deployment
- [ ] Real Google OAuth project/provider/app ID configuration and real-account test on a development build
- [ ] Analytics/error logging with PII redaction; usage/billing monitoring

### Backend foundation Phase A/B progress — 2026-10-02
- [x] Select Firebase JS SDK approach for the universal Expo app; native Google provider integration requires a development build, not Expo Go
- [x] Add fail-closed, explicit preview/emulator/development runtime config parser; add typed public/private/membership shapes and four config tests
- [x] Configure the local demo project alias and emulator ports without selecting a cloud project
- [x] Install Firebase JS SDK and rules-test dependencies; implement explicit runtime modes, AsyncStorage-backed auth persistence, session/profile/membership listener cleanup, Google credential exchange and logout
- [x] Diagnose emulator download stall: dead inherited proxy at `127.0.0.1:9`; clear proxy for download; grant Firebase CLI permission to spawn Java/write user cache; Firestore emulator JAR cached locally
- [x] Start Auth/Firestore with the demo project; Firestore rules tests passed 5/5 for unauthenticated access, public/private separation, ownership, allowed updates, cross-college isolation and denied self-approval/admin roles
- [x] Add Auth emulator session observer/logout test (1/1) and auth route-state tests (3/3); these are not real Google provider or native-persistence tests
- [x] Recheck SDK versions after audit changes: Expo 57.0.26, expo-font 57.0.4, expo-image-picker 57.0.20, React Native 0.86.3, Firebase 12.19.0; `expo install --check` up to date; Expo Doctor 21/21
- [x] Fail closed when membership is missing, mismatched or invalid; clear local VibeCheck state and remount providers/navigation on logout or UID change
- [x] Re-run typecheck, web export, navigation 12/12, poll 3/3, Firebase config 4/4, auth routing 6/6, Auth emulator 1/1 and Firestore rules emulator 5/5 against demo-vibecheck-local
- [x] Draft deny-by-default college-scoped public profile, owner-only private user and read-only membership rules; keep deployment blocked pending emulator test review
- [x] Connect the existing sign-in, college selection, pending/rejected, approved student/VP, account and logout screens to Firebase session and membership state when Firebase mode is selected
- [x] Install Expo-supported native Google sign-in package and conditional iOS scheme config; native provider still requires project OAuth values and a development build
- [x] Configure local Firebase development client values in ignored `.env.local`; keep cloud EAS variables/provider and real-account/device test pending
- [x] Implement local trusted-directory and college application/review callables with server-issued membership, resubmission, VP scope checks and one-time creator bootstrap; test against Auth/Firestore/Functions emulators on `demo-vibecheck-local`
- [x] Keep client Firestore reads/writes for directory, verification proof, enrollment and audit records denied; client membership writes remain denied
- [ ] Connect mobile application and VP review screens to the callables after email verification and deployment configuration are ready
- [ ] Real Google sign-in and native phone verification remain pending; native Google provider UI requires a development build and emulator results cannot verify a real provider account
- [ ] Populate the approved 24-category DNA catalogue later; no DNA expansion in this foundation

### Android Google sign-in preparation — 2026-10-03
- [x] Configure development package `com.vibecheck.app.dev` and record Firebase registration as pending
- [x] Install Expo SDK 57 compatible `expo-dev-client` and configure internal development APK profile in `eas.json`
- [x] Add Google Sign-In native config plugin and accept `GOOGLE_SERVICES_JSON` EAS secret file path in dynamic app config
- [x] Add EAS archive include/exclude rules and config tests; verify app config, package lock, app source/assets stay included and local env/keystore/service-account/Google Services files stay excluded
- [x] Verify `expo install --check`, Expo Doctor 21/21, typecheck, web export (672 modules), navigation (12/12), auth-routing (6/6), Firebase config (4/4), EAS config (4/4), Auth emulator (1/1) and Firestore rules emulator (5/5) on `demo-vibecheck-local`
- [x] Confirm Auth/Firestore emulator project configuration remains `demo-vibecheck-local`
- [x] Link the supplied EAS identity: slug `vibecheck-profile`, owner `sandeshshirse222`, project ID `4cec0274-6a73-4f0c-864e-4b5987c93aa3`; verify dynamic config preserves it
- [x] Inspect actual monorepo archive with installed EAS CLI; add repository-root exclusions after inspection showed the archive root was above `apps/mobile`
- [ ] Confirm Firebase Android app registration and the EAS keystore SHA-1 are set for `com.vibecheck.app.dev`; real Google sign-in remains unverified
- [x] Configure all eight public Firebase/Google values in the linked EAS `development` environment and match them against ignored local `.env.local`
- [x] Add `GOOGLE_SERVICES_JSON` in EAS development as a secret file variable; EAS CLI confirms it is present, but the secret contents are unavailable for client-side inspection
- [x] Start development APK build using existing `VibeCheck-Dev-Android` keystore without changing credentials
- [ ] Install the in-progress APK and test real Google sign-in plus native session restoration; phone verification remains pending
- [ ] Native phone verification remains pending; Android Studio remains deferred

### Firebase development adapter and EAS environment — 2026-10-03
- [x] Configure the existing Firebase adapter through ignored `apps/mobile/.env.local` using its actual runtime variable names; keep `.env.example` blank and in preview mode
- [x] Add test coverage for Firebase runtime env names, EAS identity preservation, development environment selection, emulator project pinning, and Git/EAS ignore policies
- [x] Inspect EAS development archive: app config, profile, package lock, source/assets and blank `.env.example` included; local env, Google services JSON, private credential/key files, Git pack, tests and generated file outputs excluded
- [x] Keep `.firebaserc` and Auth/Firestore emulator scripts pinned to `demo-vibecheck-local`
- [x] Add matching `EXPO_PUBLIC_FIREBASE_*` and `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` public variables to this project's EAS `development` environment; all eight compared equal to `.env.local`
- [x] Upload the Firebase Android config as `GOOGLE_SERVICES_JSON` with Secret visibility; the EAS CLI cannot read its secret file bytes outside the build service
- [x] Start Android development build `760e8104-800f-47c5-9c7f-8d4527872bb8`; current status `IN_PROGRESS`, [EAS build page](https://expo.dev/accounts/sandeshshirse222/projects/vibecheck-profile/builds/760e8104-800f-47c5-9c7f-8d4527872bb8)
- [ ] Real Google sign-in, native AsyncStorage session persistence and phone verification remain pending; no rules deployment or sample-data upload

### College selection / Firestore connectivity — 2026-10-03
- [x] Trace session/provider and root-navigation lifecycle: provider is not remounted; the old `checkingMembership` loader replaced the root navigator, then authenticated lookup errors routed back to college selection
- [x] Verify local/EAS runtime project is `vibecheck-dev-1404` in development mode; emulator connections only occur in explicit emulator mode; add safe mode/project diagnostics and cached-project mismatch guard
- [x] Keep failed membership checks on the selection screen; add Retry/Sign out paths and distinct missing-document, offline, permission-denied, and database-setup messaging without granting access
- [x] Preserve explicit sample-directory labeling; do not create membership requests or approvals client-side
- [x] Confirm read-only that `vibecheck-dev-1404` has a Standard Native `(default)` database in `asia-south1` (Spark plan)
- [x] Review active repository rules for default-deny access, private/public separation, owner scope, approved-member checks and server-only membership writes; legacy reference rules are excluded
- [x] Re-run Firestore rules emulator (5/5) and Auth emulator (1/1), both pinned to `demo-vibecheck-local`; no cloud rules deployment or data upload
- [x] Re-run typecheck, web export, navigation (12/12), auth-routing (7/7), Firebase config (6/6) and membership errors (4/4)
- [x] Inspect the deployed Firestore release/ruleset read-only after CLI reauthentication; active release is `cloud.firestore` and currently denies all reads/writes
- [x] Compare deployed rules with `backend/firebase/firestore.rules`; reviewed scoped public/private profile and self-membership reads, owner-only public profile writes, deny-all fallback, and server-only membership writes
- [x] Confirm exact deployment scope is only default Firestore rules via `firebase deploy --only firestore:rules --project vibecheck-dev-1404`; do not deploy without separate authorization
- [x] Re-run Firestore rules emulator 5/5 on `demo-vibecheck-local`
- [x] Deploy only Firestore rules after explicit authorization; command `firebase deploy --only firestore:rules --project vibecheck-dev-1404` completed successfully
- [x] Read back active `cloud.firestore` release; ruleset `96465bfb-78b3-47ac-9cb7-c7f7bced2e38` matches `backend/firebase/firestore.rules` byte-for-byte (SHA-256 `481e5ab875aea9d87665340e3adc46e2590ae5b52f7eb52bf8dd2b8bc4d5c824`)
- [ ] Re-test membership selection against the development database after rules deployment; keep real Google sign-in, native session persistence and phone verification pending device verification

### Authenticated college selection and local enrollment preview — 2026-10-03
- [x] Require a Firebase session before routing to college selection; stale `collegeSelection` without a session returns to sign-in
- [x] Show the signed-in email/display name on the authenticated college picker without logging it
- [x] Keep local application ID image and private fields in memory only; persist only preview status/college/review decision
- [x] Clearly label local VP review preview; its approve/reject actions do not authenticate a VP or issue Firebase membership
- [x] Add auth-routing and preview separation regression checks; typecheck, navigation, config/error tests and web export passed
- [x] Complete the end-to-end onboarding browser flow and Axe scans after the small contrast adjustment; QA follows Profile and Tribe entries through the current student tabs
- [ ] Independently verify native Google sign-in and session persistence on the development build; phone verification remains pending

## 2 — College and VP onboarding
- [x] Local authenticated trusted-directory callable, application validation and persistent pending/rejected/resubmit/approved transitions
- [x] College-scoped VP pending queue and review; unauthorized and cross-college calls denied; approval atomically issues student membership
- [x] Duplicate submission, repeated decision and concurrent approval handling; first creator VP bootstrap protected by trusted operator claim and designated UID
- [ ] Production directory governance and real college-email verification delivery/confirmation (Google account verification is separate)
- [x] Connect existing mobile application and VP review UI to actual emulator callables; persistent pending/rejected/resubmit, authorized queue/review, server membership listener and recoverable errors
- [x] Complete app browser integration on `demo-vibecheck-local`: submit → pending/reload → VP queue → reject/reload → resubmit → approve → student tabs; interrupted queue/retry and logout/account switch clear user state
- [x] Diagnose slow first VP queue call using local endpoint/region, valid Auth/VP authorization and cold/warm response timing; use bounded 60-second startup allowance and explicit Retry
- [x] Provide runnable Windows setup, synthetic accounts and explicit optional phone LAN config in `docs/architecture/ONBOARDING_LOCAL_DEMO.md`; preserve loopback defaults
- [ ] Run the emulator-connected journey on the installed phone development client; native Google sign-in and native persistence remain pending
- [ ] Configure private ID storage, upload validation, retention and deletion before any real ID capture/upload
- [ ] Approved membership access revocation and operational review/audit workflow
- [ ] Group creation/name/logo uniqueness + permanent creator assignment
- [ ] Atomic max-three VP invariant and scoped delegated permissions
- [ ] Moderators, soft removals, audit log and group branding publication

## 3 — Identity and social features

### Expanded DNA catalogue Stage A — 2026-10-04

- [x] Record user's Stage A browser approval as user-reported verification only; retain native verification as pending

- [x] Import/validate canonical 28-category draft and deterministic mobile mirror: 290 prompts, 280 tags, 23 named pools; use the five actual JSON clusters
- [x] Connect existing owner DNA/category routes; search/filter, optional prompts, answered/skipped progress, one-prompt Back/Skip/Next and validation/recovery
- [x] Enforce exactly seven only for answered future.q01; other multi limits are maximums; all prompts skip; validate stable IDs/versions and 400-character plain text
- [x] Search named labels/aliases with bounded lists; separate Other text; exclusive None/Prefer not to say
- [x] Profile navigation web with hidden labels/accessible Reveal and zero to four explicitly selected highlights; no raw-answer publication or invented scores
- [x] Separate session-only catalogue drafts from persisted intro/profile; scope memory by account/mode/college/auth state; preserve guards, five tabs, SDK, Duel and artwork/motion
- [x] Typecheck/export (682 modules), catalogue 7/7, navigation 12/12, auth-routing 11/11, config 6/6; browser journey and five Axe scans including 320px/reduced motion; strict design audit zero findings
- [x] Document Stage A limits/runnable Windows checks; preserve existing cloud configuration/rules, with no deployments/uploads/billing
- [x] Stage B: private persistent answers, trusted backend validation/authorization, retry/revision handling, sharing/revocation and connected-account emulator lifecycle tests on demo-vibecheck-local
- [ ] Migrate historical Lab/profile-flow/dna-extra sample-content browser fixtures; review pending named identities before release
- [ ] Native phone/session persistence, real Google sign-in and cloud onboarding/profile integration verification

Stage A answers/highlights clear on refresh; it is owner UI/content validation, not private backend persistence. The supplied 28-category draft supersedes earlier 24-category scope references. Matching, scoring and expanded VP access remain outside this milestone.

### Expanded DNA Stage B — verified locally, 4 October 2026

- [x] Implement private answer/skip/category progress and explicit 0–4 highlight persistence with trusted ownership/membership/version/ID/limit validation
- [x] Implement atomic revision checks, bounded idempotency receipts and acknowledgement-only save feedback; keep preview/cloud modes isolated
- [x] Implement per-answer confirmed college sharing and revocation using separate projections; deny VPs/private cross-user reads; connections audience disabled at this milestone; implemented separately in the 10 October section above
- [x] Confirm reused emulators target demo-vibecheck-local and preserve unrelated data/processes/screenshots
- [x] Rerun trusted DNA/Firestore tests 4/4, typecheck/export (683 modules), catalogue 7/7, navigation 12/12, auth-routing 11/11, config 6/6 and membership errors 4/4
- [x] Complete browser persistence after refresh/sign-in, failed answer/skip/highlight saves and Retry, confirmed sharing/revocation, other-student/VP private denial, account switching/concurrent edits, malformed-record recovery and membership revocation; Axe passed
- [x] Required Stage B checks passed before preparing the local commit
- [ ] Native phone/session persistence, real Google sign-in and cloud integration verification

Earlier approval-review rejection and preview-export/extra-Back harness failures were not passes. Corrected full runs passed; no rejection was bypassed. At this 4 October milestone, native/cloud integration and connections audience remained pending; see the 10 October emulator implementation above. See STATUS.md and DNA_CATALOGUE.md for runnable commands, current scope and environment limitations.

### Explicit DNA answer sharing with accepted connections — 10 October 2026

- [x] Enable the connections audience only through the trusted accepted-connection model; each answer/audience change requires explicit owner confirmation.
- [x] Recheck owner and reader approved-student membership, completed onboarding, same-college scope, current accepted relationship and matching acceptance generation on every callable read; keep VP, incomplete, revoked and cross-college access denied.
- [x] Keep canonical answers owner-only and client writes denied. Keep projections separate; return only deliberately shared answer labels/content, never answers in Discover lists, public profiles or highlights.
- [x] Atomically replace/delete grants for audience changes, unsharing, editing and skipping. Removed relationships cannot read; reconnecting does not restore old consent. Reject new sharing against a removed pair even if its stale acceptedAt remains.
- [x] Add the accepted-connections confirmation and Discover-owned shared-answer detail with loading, empty, denied, unavailable, Retry, refresh/revocation clearing, stale-response handling and account-scope cleanup; keep development unavailable and preview separate.
- [x] Emulator tests on demo-vibecheck-local: DNA 5/5, connections 3/3, Discover 1/1, Firestore rules 8/8.
- [x] Two-account connected browser journey: explicit share/reader access, unrelated-reader denial, Retry, refresh, unshare, removal, account switching and Axe on connected profile/shared-answer detail.
- [x] Typecheck, catalogue 7/7, navigation 13/13, auth-routing 11/11, Firebase configuration 6/6, syntax and diff checks; fresh emulator web export 688 modules.
- [ ] Native phone verification, native session persistence, real Google sign-in and cloud rollout/deployment of the reviewed rules and callables.

### Mobile browser readiness — 2026-10-04

- [x] Add web-only guarded linking, direct detail refresh, browser Back/Forward and a local SPA fallback preview server; keep native linking unchanged
- [x] Preserve fixed five tabs while meeting 44px browser touch targets, narrow scrolling, web input sizing, sheet focus/history close and browser keyboard viewport handling
- [x] Add browser image selection validation/cancellation/error states without creating uploads or changing native ImagePicker behavior
- [x] Prevent cache-only membership snapshots from being treated as missing membership; fail closed with existing Retry/Sign out
- [x] Run fresh preview/emulator exports, typecheck, navigation (12), auth-routing (11), config (6), membership errors (4), catalogue (7), URL guards (2), membership listener (2), strict UI audit, preview/Axe and demo-emulator browser checks
- [ ] Verify Android Chrome and iPhone Safari on actual phones, including keyboard, browser chrome, safe area, rotation, larger text and picker cancellation
- [ ] Verify real Google sign-in, native session persistence, private Storage uploads, notifications and production hosting separately

### Student profile and introductory Vibe milestone — 2026-10-04

- [x] User-reported manual browser check (2026-10-04, local `demo-vibecheck-local`): created student profile returns after browser refresh
- [x] User-reported manual browser check (2026-10-04, local `demo-vibecheck-local`): sign-out/sign-in to the same synthetic student account restores the profile and introductory Vibe result

These two checks are recorded from the user's report, not independently observed by Codex; other manual tests are not marked complete by this report. Existing cloud configuration and previously deployed rules are unchanged.

### Android phone-browser report — 2026-10-05

- [x] User-reported manual Android phone-browser check against local `demo-vibecheck-local`: DNA answer save, restoration after refresh and sign-out/sign-in, fixed five-tab navigation, and written-answer keyboard use
- [ ] Real Google sign-in, cloud integration, private uploads, notifications, Safari and native-app verification remain pending

- [ ] Native phone testing, native session persistence and real Google sign-in verification
- [ ] Cloud onboarding/profile integration

- [x] Record user-reported browser/emulator application/approval, five tabs, refresh and sign-out observations; retain native/Google verification as pending
- [x] Gate approved students through existing profile creation and six-question intro; loading/error/offline records cannot open student tabs
- [x] Atomically reserve globally unique lowercase username; persist public display name, bio and preset avatar; keep verification and answers private
- [x] Save private question progress with backend ID/option/version/order/revision validation and safe retries; refresh resumes committed answers
- [x] Save deterministic `intro-v1` summary and completion through backend only; six preferences complete no DNA categories
- [x] Connect Profile display/edit to persisted profile and show private restored intro summary; expanded interests remain preview-only
- [x] Test actual browser approval → profile/conflict → six questions/refresh → summary → Home/refresh → logout/account switching → restored results, interrupted saves/Retry, offline recovery and revocation
- [x] Recheck typecheck/web export, navigation (12), auth-routing (11), config (6), membership errors (4), actual onboarding/profile backend (7+3) and rules (6) on demo-vibecheck-local
- [x] Document question sources/scoring, server schema and runnable Windows synthetic demonstration; preserve existing cloud config and processes, no deployments/billing
- [ ] Verify the profile/test journey and session restoration on a native phone; independently verify real Google sign-in
- [ ] Deploy reviewed profile/test callables and revised rules only after separate authorization and cloud readiness review
- [x] Persist expanded DNA answers/skips and 0-4 highlights locally (Stage B; older 24-category scope superseded)
- [ ] Complete content release approval for the 28-category draft and pending named identities

- [ ] Discover/search pagination and visibility controls
- [ ] Requests/connections/block/report; friend rounds
- [ ] Duel sessions, asynchronous answers, reveal and optional college leaderboard
- [ ] Announcements, polls, notifications, real growth aggregates

## 4 — Chat
- [ ] Tribes college/room-scoped realtime listeners and pagination
- [ ] Delivery/retry/idempotency, attachments, moderation and blocking
- [ ] Define online/last-seen privacy; presence implementation choice
- [ ] Select audited E2EE provider/protocol; settle multi-device/recovery
- [ ] Encrypted DMs/attachments, key changes/revocation, two-device verification
- [ ] Push token lifecycle and notification permissions without plaintext leaks

## 5 — Beta and release
- [ ] Complete privacy/settings actions against actual server state
- [ ] Account deletion/export/retention workflow and backup/restore drill
- [ ] Security/accessibility review, real-device offline/performance checks
- [ ] Crash reporting, alerting, cost monitoring, support and abuse operations
- [ ] Small college beta, release signing, store privacy forms and rollout/rollback
