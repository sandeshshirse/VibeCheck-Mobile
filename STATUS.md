# Status at packaging — 2 October 2026

| Area | Actual state |
|---|---|
| Frontend | Existing connected Expo UI, 158 exported screen symbols, regrouped into feature directories |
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
- This packaged workspace has no `.git` directory, so milestone commits cannot be created here.
