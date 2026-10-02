# VibeCheck — development handoff

Start here: **START_HERE.md**, then **CODEX_HANDOFF.md**. Open this extracted VibeCheck folder in VS Code.

This is an organised repository containing the complete recovered Expo frontend snapshot, editable React Native SVG artwork, HTML galleries, browser preview, supplied requirements and an explicit backend scaffold. It is not an Instagram codebase, a deployed backend, an APK/IPA or a claim of production readiness.

## Main directories
| Directory | Responsibility |
|---|---|
| `apps/mobile` | Runnable Expo student app + separate VP routes, organised by feature |
| `backend/functions` | Future Firebase callable/event handlers and tested pure permission policies |
| `backend/firebase` | Deny-by-default starter rules and empty index configuration |
| `packages/contracts` | Shared wire formats, lifecycle and API specifications |
| `docs` | Setup, architecture, security, roadmap, source/page inventories |
| `docs/reference` | Supplied original project documents and separate legacy Vite scaffold |
| `assets/doodles` | Standalone school SVG; dynamic SVG artwork remains in mobile shared components |
| `previews/web` | Compiled browser preview regenerated from the packaged source |
| `previews/galleries` | Existing self-contained HTML screenshot galleries |
| `tools` | Source integrity and ZIP packaging checks |
| `.github/workflows` | Build/typecheck/domain-policy CI; no deployment credentials |

## Current state
The app demonstrates onboarding, profile/DNA, discovery/connections, friend rounds, Tribes, Duels, settings, admin onboarding, VP control, branding and group management with local sample data. Local state is not a secure server identity or live college membership.
Google sign-in, college email verification, live approvals, realtime messaging, encrypted DMs, push notifications and production analytics require implementation.
The requested Clubs Coming soon screen and student/VP entry points were restored during packaging.

Do not deploy the original uploaded Firestore/Storage rules: they are retained for reference and need a scoped security review. The active scaffold intentionally denies all data access.
