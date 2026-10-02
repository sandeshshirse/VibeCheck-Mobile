# Status at packaging — 2 October 2026

| Area | Actual state |
|---|---|
| Frontend | Existing Expo UI with a shared student tab shell, 159 exported screen symbols, regrouped into feature directories |
| Artwork | Editable TSX SVG illustrations preserved; standalone school SVG included |
| Browser preview | Rebuilt and verified during packaging; see validation report |
| QA evidence | Historical reports/fixtures retained separately from new packaging validation |
| Phone app | Source present; no signed APK/IPA, EAS account, SDK device verification or real-device test |
| Auth/database | Preview state remains in the UI; typed Firebase client/service preparation is present but not wired to screens |
| Backend | Firebase JS SDK client, typed repositories and demo Auth/Firestore emulator setup are prepared; no live handlers |
| Rules | College-scoped public profiles, owner-only private records and server-issued memberships are drafted; emulator tests pending |
| Chat | Local Tribes samples; live rooms and personal DM implementation pending |
| E2EE | Requirement only; no encryption protocol implementation |
| Clubs | Coming soon screen restored with student home and VP groups entry points; full club management reserved |
| Legacy uploaded web files | Reference only; no full Vite src directory supplied |

The recovered runtime App.tsx and source exactly matched the latest local Branding/Groups source archive before directory relocation. No unavailable Notion-only update is claimed recovered. Older section ZIPs are cumulative snapshots, not independent missing modules. One Mutuals archive was invalid; equivalent connections source is present in the latest cumulative app.

## Milestone 0 recheck — 2 October 2026

- `npm ci` in `apps/mobile`: completed from the preserved lockfile; initial audit reported 12 findings before compatible SDK/dev-tool alignment.
- Runtime: Node v20.18.0 / npm 10.8.2. Expo export and React Native warn this Node version is below the required v20.19.4 minimum; project guidance asks for Node 22.13+.
- `npm run typecheck`: passed.
- `npm run build:web`: passed; Expo exported 593 modules to `apps/mobile/dist`.
- Initial `npx expo-doctor`: 16/18 checks passed; network failure on Expo config schema and initial TypeScript/@types mismatches. Subsequent compatible alignment is recorded below.
- Route inventory: 158 exported screen symbols, including aliases; navigation action inventory is in `docs/inventory/navigation-actions.json`.
- `npm start -- --lan` in `apps/mobile`: Metro served `exp://172.17.175.73:8081` and displayed an Expo Go QR code. A real device has not scanned it; native SDK/device compatibility and account/project configuration remain unverified.
- This package initially had no `.git` directory. Git was initialized during Navigation Phase 1 and the full baseline was committed before navigation edits.

## Toolchain compatibility update — 2 October 2026

- Node `v24.13.0` is installed under the existing Windows nvm installation and satisfies Expo 57 / React Native 0.86's declared engine range (`^20.19.4 || ^22.13.0 || ^24.3.0 || >=25.0.0`). Validation commands used a PowerShell-local PATH prefix for that executable. The machine's normal `node` still resolves to `v20.18.0`; `nvm use 24.13.0` did not complete in this environment.
- Added that Node engine range to `apps/mobile/package.json`. Aligned the Expo image-picker manifest to `~57.0.20`; the preserved lockfile and installed package were already at `57.0.20`. Expo SDK remains `57.0.26`.
- Under Node `v24.13.0`: `npm run typecheck`, `npm run export:web`, `npm run test:navigation` (12/12), `node tests/home-feed.cjs` (3/3), and `npm audit --offline` passed; latest Firebase service edits were rechecked for type safety.
- Updated TypeScript to `~6.0.3`, `@types/react` to `~19.2.4`, and Expo Doctor to 1.20.4 using SDK-compatible lockfile changes. `EXPO_OFFLINE=1 npx expo install --check` reports Expo dependencies up to date (with the expected warning that offline validation is unreliable). Expo Doctor ran 21 checks: 20 passed; its Expo config schema check failed because the Expo API TLS connection was cut off. No dependency mismatch was reported in that run.
- Local Node PATH selection is still used because `nvm use 24.13.0` did not complete; standard shell continues resolving Node `v20.18.0`.

## Backend foundation — Phase A/B — 2 October 2026

- Added Firebase JS SDK 12.19.0 client/service layer with explicit preview/emulator/development modes, React Native AsyncStorage auth persistence, Google ID-token credential exchange, logout and cancellable Auth/profile/membership listeners. Preview UI remains unwired and isolated. Four config tests pass.
- Added the emulator-only default project ID `demo-vibecheck-local`; Firebase CLI `15.22.3` recognized it as a demo project. Auth/Firestore ports remain `9099`/`8080`; no real Firebase project or credentials were configured.
- Drafted college-scoped public-profile, owner-only private-user, and read-only membership rules. The rules are **not emulator-tested or approved for deployment**. The rules test suite and dependencies are installed. Firebase CLI recognized `demo-vibecheck-local`, returned HTTP 200 while downloading the Firestore emulator artifact, then stalled while streaming it; neither Auth nor Firestore emulator started and rules tests remain blocked.
- Firebase client initialization, AsyncStorage persistence, session/profile/membership cleanup and logout are implemented but not device-verified or wired into screens. Current preview UI/data stays separate and is not uploaded. Config tests pass; actual Auth/Firestore rules tests are pending emulator startup.
- Google integration direction: Firebase JS SDK for the universal Expo app; Google native sign-in requires a custom development build and does not work in Expo Go. Firebase/OAuth project IDs, provider credentials and Android/iOS app identifiers are pending. Google email verification and college membership/approval remain separate.
- Native phone verification remains pending. The complete 24-category DNA catalogue remains upcoming work.

## Navigation Phase 1 — 2 October 2026

- Added React Navigation bottom tabs 7.20.0; Expo SDK and existing runtime versions are unchanged.
- Student shell order: Home, Discover, Tribes, Chats, Profile. Each tab owns a native stack; contextual shortcuts target that owner. Onboarding and VP screens remain in the root stack.
- Removed Profile's five-item mock navigation, Discover's three-item navigation, Duel's four-item feature menu, Settings' three-item footer links, and Home's repeated feature shortcuts.
- Profile's top-right animated menu routes to Settings and privacy, Help and support, or About. The shared accessible Modal handles Android Back by closing the sheet. Development onboarding preview is under About only in development builds.
- Clubs remains reachable from Home and opens Coming soon. Chats clearly says personal threads, delivery, and encryption are not implemented.
- `npm --prefix apps/mobile run test:navigation`: 9/9 checks passed. Checks cover tab order/icons, owner registrations, nested/context routing, Profile menu destinations, Back behavior, hidden-tab routes, duplicate-entry cleanup, and root separation.
- `npm run typecheck`: passed. `npm run build:web`: passed; 640 modules exported to `apps/mobile/dist`.
- Native phone verification remains pending. Local browser rendering was not performed: the in-app browser runtime and a Playwright Chromium executable are unavailable in this environment. The exported directory returned HTTP 200 from a temporary local server.
- Baseline commit: `6fc23d3` (`chore: establish VibeCheck project baseline`).

## Profile layout and Duel entry cleanup — 2 October 2026

- Added shared spacing tokens and 16px clearance below the equal-height Profile DNA/Explore Tags card row; text now wraps naturally in narrow cards, with row spacing reserved for card press/shadow clearance.
- Consolidated the former mutual-friend compatibility and expanded Duel shortcuts into one prominent Profile Vibe Duel card. It routes to the canonical Duel flow, which retains Same Wavelength / Know Your Friend modes and offers mutual friends as opponents when available.
- Profile and Discover both enter `DuelStart`. Bottom-tab labels, Home, doodles, colors and motion are unchanged.
- `npm run test:navigation`: passed, 10/10. `npm run typecheck`: passed. `npm run build:web`: passed; 640 modules exported to `apps/mobile/dist`.
- Export emitted the existing unsupported Node v20.18.0 warning (minimum v20.19.4). Native phone verification remains pending.

## Phase 2 — Student college Home feed — 2 October 2026

- Replaced the onboarding-style student Home with the ordered college feed: existing branding/logo with SVG fallback, compact campus doodle, pinned announcement/details, local poll, Tribes plans/activity, and Clubs Coming soon. Home root no longer shows the onboarding Back control.
- Home reads existing VP/Admin announcements and polls plus local Tribes plans/messages. Poll votes remain screen-local demo state, support active/voted/closed states, and never invent campus-wide totals. Empty states cover announcements, polls, plans and Tribe activity.
- `HomeAnnouncement` belongs to Home; plan/room cards route to existing Tribes-owned detail screens. Five tabs and their labels remain unchanged; Profile and VP screens were not visually changed.
- `npm run typecheck`: passed. `npm run build:web`: passed; 642 modules exported to `apps/mobile/dist`. Export reported existing Node v20.18.0 warning (minimum v20.19.4).
- `npm run test:navigation`: passed, 12/12. `node tests/home-feed.cjs`: passed, 3/3 local poll-model checks. Browser screenshot inspection and native phone verification remain pending.
