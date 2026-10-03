# Status at packaging — 2 October 2026

| Area | Actual state |
|---|---|
| Frontend | Existing Expo UI with a shared student tab shell, 159 exported screen symbols, regrouped into feature directories |
| Artwork | Editable TSX SVG illustrations preserved; standalone school SVG included |
| Browser preview | Rebuilt and verified during packaging; see validation report |
| QA evidence | Historical reports/fixtures retained separately from new packaging validation |
| Phone app | Source present; no signed APK/IPA, EAS account, SDK device verification or real-device test |
| Auth/database | Explicit preview and Firebase modes; existing sign-in, session gate, membership routing and logout use typed Firebase services in Firebase modes |
| Backend | Firebase JS SDK client, typed repositories and demo Auth/Firestore emulator setup are prepared; no live handlers |
| Rules | College-scoped public profiles, owner-only private records and server-issued memberships passed local Firestore emulator tests; not deployed |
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
- Updated TypeScript to `~6.0.3`, `@types/react` to `~19.2.4`, and Expo Doctor to 1.20.4 using SDK-compatible lockfile changes. `EXPO_OFFLINE=1 npx expo install --check` reports Expo dependencies up to date (with the expected warning that offline validation is unreliable). After adding the dynamic Google URL-scheme config, Expo Doctor passed 21/21 checks with no issues. The Expo SDK remains 57.0.26.
- Local Node PATH selection is still used because `nvm use 24.13.0` did not complete; standard shell continues resolving Node `v20.18.0`.

## Backend foundation — Phase A/B — 2 October 2026

- Added Firebase JS SDK 12.19.0 client/service layer with explicit preview/emulator/development modes, React Native AsyncStorage auth persistence, Google ID-token credential exchange, logout and cancellable Auth/profile/membership listeners. Firebase modes are wired through the existing auth UI; preview remains isolated. Four config tests pass.
- Added the emulator-only default project ID `demo-vibecheck-local`; Firebase CLI 15.32.1 recognized it as a demo project and ran the passing Auth/Firestore suites. Auth/Firestore ports remain `9099`/`8080`; no real Firebase project or credentials were configured.
- Initial emulator diagnosis found `HTTP_PROXY`, `HTTPS_PROXY` and `ALL_PROXY` inherited as `127.0.0.1:9`; that port had no listener. Direct TCP to registry and Google storage was reachable, but Firebase CLI Java spawn and per-user config writes needed permissions outside the sandbox. With proxies cleared and an approved run, the 138 MB Firestore JAR downloaded and both demo emulators started.
- Firestore emulator rules suite passed 5/5: unauthenticated read/write denial, public profile allowlist (phone/ID path blocked), authorized owner create/update, private owner isolation, cross-college access isolation, and denied client membership/approval/admin writes. Rules are **not deployed** and still need review.
- Connected the existing Google sign-in screen to Firebase browser sign-in or the native Google Sign-In SDK, with loading/cancellation/setup/network/provider error handling. Firebase session restoration drives the root route to sign-in, college selection, pending, rejected, student tabs, or the existing VP dashboard according to membership state. The client cannot create or approve memberships. Explicit preview mode remains separate.
- Auth emulator session observer/logout passed 1/1 using an ephemeral emulator email/password account; auth-routing checks passed 3/3. These checks do not verify native AsyncStorage restoration on a device or real Google account sign-in.
- A non-force `npm audit fix` applied compatible updates. The subsequent online audit is recorded in the 3 October recheck below; its dry run offers only breaking downgrades for the remaining dependency chains. No force fix was applied.
- Google native sign-in requires a development build, not Expo Go. Remaining setup: authorized Firebase development project, Android application ID and signing SHA-1, iOS bundle ID/reversed URL scheme, Google provider enabled and OAuth Web client ID. Android Studio remains deferred.
- College directory/application submission is not connected: the existing selection screen uses explicitly marked sample directory entries and only checks a pre-existing server membership. Missing membership does not create a pending request. ID capture/upload remains unimplemented.
- Native phone verification remains pending. The complete 24-category DNA catalogue remains upcoming work.

## Auth hardening and dependency recheck — 3 October 2026

- Rechecked the locked toolchain: Node `v24.13.0`; Expo `57.0.26`; SDK packages `expo-font 57.0.4` and `expo-image-picker 57.0.20`; React `19.2.3`; React Native `0.86.3`; Firebase `12.19.0`; native Google Sign-In `16.1.5`. `npx expo install --check` reports dependencies up to date and Expo Doctor passes 21/21.
- Membership routing now requires a signed-in Firebase session plus an actual membership record with `status: approved` and a recognized `student` or `vp` role. Missing, mismatched or invalid membership data returns to college selection; membership listener errors cannot keep protected navigation open.
- Logout unsubscribes membership state, removes the selected-college key and clears VibeCheck local account/preview state. The feature-provider tree and NavigationContainer remount on UID changes or sign-out, clearing in-memory feature state and navigation history. Development/emulator modes cannot use the preview route gate.
- Rechecked: `npm run typecheck` passed; `npm run export:web` passed (672 modules); navigation 12/12; Firebase config 4/4; auth routing 6/6; local poll checks 3/3; Auth emulator 1/1; Firestore rules emulator 5/5. Both emulator commands used only `demo-vibecheck-local`. Expo Doctor passed 21/21. Emulator auth tests do not verify real Google sign-in or device persistence.
- Online `npm audit`: 26 affected package records, 11 moderate and 15 high, 0 critical. `npm audit --omit=dev`: 17 affected records, 8 moderate and 9 high. Runtime paths are Expo 57.0.26 → `@expo/cli` / config tooling → `node-forge 1.4.0` (also `@expo/config-plugins` → `xcode` → `uuid 7.0.3`), Firebase 12.19.0 → `@firebase/firestore 4.17.2` → `@grpc/grpc-js 1.9.16`, and native Google Sign-In → Expo. The patched gRPC releases (1.13.6 / 1.14.5) fall outside Firestore's current `~1.9.0` dependency range; wait for a compatible Firebase 12 update and re-run Firestore tests rather than overriding it.
- Development-only paths: `@firebase/rules-unit-testing` → Firebase/Firestore/gRPC; `firebase-tools 15.32.1` → `@google-cloud/pubsub` → `@opentelemetry/core 1.30.1`; `firebase-tools` → `gaxios 6.7.1` → `uuid 9.0.1`; and `firebase-tools` → `proxy-agent` → `pac-proxy-agent` → `get-uri 6.0.5` → `basic-ftp 5.3.1`. Patched ranges identified by the advisories are OpenTelemetry Core ≥2.8.0, basic-ftp ≥6.2.1 and uuid ≥11.1.1; these require compatible upstream Firebase CLI dependency updates. Keep Firebase CLI 15.32.1 for the emulator workflow and recheck its supported 15.x updates.
- The online audit dry run reports up to date and proposes only downgrades: Expo to 44.0.6, Firebase to 9.14.0, or Firebase CLI to 14.23.0. Those violate the locked SDK/backend requirements. The node-forge advisory currently lists no patched release. No `--force`, dependency override, SDK change, or Firebase downgrade was used.
- Supplied development project `vibecheck-dev-1404` is configured for local adapter use through ignored `.env.local`; its matching EAS development variables are still pending. `.env.example` remains preview mode; `.firebaserc` and emulator scripts stay on `demo-vibecheck-local`. Real Google sign-in, native persistence and phone verification remain pending. No cloud rules were deployed. Android Studio and device verification remain deferred/pending.

## Android Google sign-in preparation — 3 October 2026

- Before the prior preparation, `app.json` had an empty Android object and there was no `eas.json` or `extra.eas.projectId`. The project is now linked as recorded below.
- Proposed development package: `com.vibecheck.app.dev`. Added it to Expo Android config; confirm this identifier before Firebase registration. No Firebase app was registered. Added Expo SDK 57 compatible `expo-dev-client` `~57.0.19` using `npx expo install`; Expo SDK remains `57.0.26`.
- Added `eas.json` development profile for an internal Android APK (`developmentClient`, `distribution: internal`, `android.buildType: apk`, EAS `development` environment) and added the Google Sign-In config plugin. `GOOGLE_SERVICES_JSON` is accepted as an EAS file-variable path for `android.googleServicesFile` after configuration.
- Added app and repository-root `.easignore` rules and `.gitignore` protections: local `.env*` (except blank templates), `google-services.json`, `credentials.json`, private keys/keystores, service-account JSON, Git metadata, generated output, tests and QA are excluded. `app.json`, `app.config.js`, `eas.json`, package files, `src/` and assets remain included. Initial EAS archive inspection revealed the EAS monorepo archive is rooted above `apps/mobile`; root-level exclusions were added and confirmed with a second archive inspection. `npm run test:eas-config` covers these rules.
- Expo config resolves `android.package=com.vibecheck.app.dev`. The EAS profile selects the `development` environment. At this point EAS project ID and Google Services path were blank/unset. `npx expo install --check` reports up to date; Expo Doctor 21/21; typecheck and web export (672 modules), navigation (12/12), auth routing (6/6), Firebase config (4/4) pass.
- The online audit after adding `expo-dev-client` reports 38 advisories (10 moderate, 28 high, 0 critical); `npm audit --omit=dev` reports 28 (7 moderate, 21 high). The runtime graph also includes Expo/Metro → `@expo/metro-file-map` → `micromatch` → `braces`. No `npm audit fix`, downgrade or force option was run as part of this preparation. See the dependency remediation note above for the existing compatible-version constraints; re-audit after SDK-compatible upstream fixes.
- Final checks: `npm run test:eas-config` 4/4; Firebase Auth emulator 1/1 and Firestore rules emulator 5/5 both passed on `demo-vibecheck-local`. No cloud account or Firebase endpoint was used.
- Firebase/EAS registration steps and signing SHA-1 retrieval are documented in `apps/mobile/src/services/auth/README.md`. The EAS project and local Firebase client config are now set, while Firebase Android registration, EAS development environment variables, signing-key creation, Google sign-in and native-device verification remain pending. Emulator scripts remain pinned to `demo-vibecheck-local`; no sample data or rules were deployed. Android Studio remains deferred.

## Firebase development adapter and EAS archive — 3 October 2026

- Configured the existing adapter from the supplied public client values in ignored `apps/mobile/.env.local`; the existing `EXPO_PUBLIC_FIREBASE_*` names match `firebaseClient.ts` and `FirebaseSession.tsx`, and the Google Web client ID is read directly by the existing sign-in service. `.env.example` remains blank with `EXPO_PUBLIC_FIREBASE_MODE=preview`. No Analytics, client secret, service account or private key was added.
- Confirmed Expo identity in `app.json`: slug `vibecheck-profile`, owner `sandeshshirse222`, EAS project ID `4cec0274-6a73-4f0c-864e-4b5987c93aa3`, Android package `com.vibecheck.app.dev`. `app.config.js` preserves these inherited identity values and adds the native Google plugin / EAS file-variable path without changing Firebase initialization. The development profile explicitly uses EAS `development`.
- EAS CLI 24.10.0 `build:inspect --platform android --stage archive --profile development` completed locally; it did not start a build or upload. Inspection showed that this monorepo's archive root is above `apps/mobile`, so a repository-root `.easignore` was added. Reinspection confirmed app config, EAS config, lockfile, source, assets and the blank template are included; `.env.local`, `google-services.json`, credentials, keystores/private-key files, Git pack data, app test files and generated output are excluded. Config tests assert the rules. No local Firebase file or private credential appears in the inspected archive.
- Local Metro configuration is available through Expo's `.env.local` loading. Cloud EAS has not been configured: add the same `EXPO_PUBLIC_FIREBASE_*` and `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` values to this linked project's **development** EAS environment as public/plain-text variables, and upload the downloaded Android config as `GOOGLE_SERVICES_JSON` with **File** type and **Secret** visibility. `GOOGLE_SERVICES_JSON` is not present locally yet.
- Emulator defaults remain `demo-vibecheck-local`. Preview mode remains a separate explicit mode; development session/auth/membership guards remain in force and listener errors fail closed. No rules deployment or sample-data upload occurred. Real Google sign-in, native session persistence and phone verification remain pending; Android Studio remains deferred.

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
