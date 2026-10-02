# Implementation checklist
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
- [x] Online audit ran after Google provider install; applied compatible non-force updates and reran it: 40 findings (13 moderate, 27 high, 0 critical)
- [ ] Review remaining Expo `node-forge` and Firebase Firestore `@grpc/grpc-js` advisories; available automated remediation would downgrade Expo/Firebase, so no `--force` fix was applied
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
- [x] Draft deny-by-default college-scoped public profile, owner-only private user and read-only membership rules; keep deployment blocked pending emulator test review
- [x] Connect the existing sign-in, college selection, pending/rejected, approved student/VP, account and logout screens to Firebase session and membership state when Firebase mode is selected
- [x] Install Expo-supported native Google sign-in package and conditional iOS scheme config; native provider still requires project OAuth values and a development build
- [ ] Configure real Firebase/Google project, app IDs and OAuth provider; test with a real Google account on a development build
- [ ] Connect a trusted college directory and application/review service; client membership writes remain denied
- [ ] Real Google sign-in and native phone verification remain pending; native Google provider UI requires a development build and emulator results cannot verify a real provider account
- [ ] Populate the approved 24-category DNA catalogue later; no DNA expansion in this foundation

## 2 — College and VP onboarding
- [ ] College directory, allowed email domains and email verification
- [ ] Private ID upload, request review and pending/rejected/resubmit screens
- [ ] Approved membership and access revocation
- [ ] Group creation/name/logo uniqueness + permanent creator assignment
- [ ] Atomic max-three VP invariant and scoped delegated permissions
- [ ] Moderators, soft removals, audit log and group branding publication

## 3 — Identity and social features
- [ ] Persist profile/DNA/tags and approved full question catalogue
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
