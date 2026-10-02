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
- [ ] Resolve Node engine mismatch (current 20.18.0; dependencies require at least 20.19.4 or 22.13.0); rerun Doctor on supported Node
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
- [ ] Google sign-in/native OAuth configuration; persistent session/logout
- [ ] Public/private user split and validated profile writes
- [ ] Scoped rules + emulator allow/deny tests
- [ ] Analytics/error logging with PII redaction; usage/billing monitoring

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
