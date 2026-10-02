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
