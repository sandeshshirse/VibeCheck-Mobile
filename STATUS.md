# Status at packaging — 2 October 2026

| Area | Actual state |
|---|---|
| Frontend | Existing Expo UI with a shared student tab shell, 159 exported screen symbols, regrouped into feature directories |
| Artwork | Editable TSX SVG illustrations preserved; standalone school SVG included |
| Browser preview | Rebuilt and verified during packaging; see validation report |
| QA evidence | Historical reports/fixtures retained separately from new packaging validation |
| Phone app | Source present; no signed APK/IPA, EAS account, SDK device verification or real-device test |
| Auth/database | Local preview state only; no Firebase SDK adapter wired |
| Backend | Pure policy scaffold and specs; no live Firebase handlers |
| Rules | Active deny-all scaffold; not application-ready rules |
| Chat | Local Tribes samples; live rooms and personal DM implementation pending |
| E2EE | Requirement only; no encryption protocol implementation |
| Clubs | Coming soon screen restored with student home and VP groups entry points; full club management reserved |
| Legacy uploaded web files | Reference only; no full Vite src directory supplied |

The recovered runtime App.tsx and source exactly matched the latest local Branding/Groups source archive before directory relocation. No unavailable Notion-only update is claimed recovered. Older section ZIPs are cumulative snapshots, not independent missing modules. One Mutuals archive was invalid; equivalent connections source is present in the latest cumulative app.

## Milestone 0 recheck — 2 October 2026

- `npm ci` in `apps/mobile`: completed from the preserved lockfile; 540 packages installed, 12 audit findings (8 moderate, 4 high).
- Runtime: Node v20.18.0 / npm 10.8.2. Expo export and React Native warn this Node version is below the required v20.19.4 minimum; project guidance asks for Node 22.13+.
- `npm run typecheck`: passed.
- `npm run build:web`: passed; Expo exported 593 modules to `apps/mobile/dist`.
- `npx expo-doctor`: 16/18 checks passed. The Expo config schema check could not reach Expo API (connect timeout). Dependency check reports TypeScript 7.0.2 (expected ~6.0.3) and @types/react 19.3.0 (expected ~19.2.4). Lockfile unchanged.
- Route inventory: 158 exported screen symbols, including aliases; navigation action inventory is in `docs/inventory/navigation-actions.json`.
- `npm start -- --lan` in `apps/mobile`: Metro served `exp://172.17.175.73:8081` and displayed an Expo Go QR code. A real device has not scanned it; native SDK/device compatibility and account/project configuration remain unverified.
- This package initially had no `.git` directory. Git was initialized during Navigation Phase 1 and the full baseline was committed before navigation edits.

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
