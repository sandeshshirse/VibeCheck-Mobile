# First prompt for VS Code Codex

You are working on VibeCheck, a college social app for Android and iOS. Inspect this repository and read AGENTS.md, STATUS.md, docs/architecture, docs/security and the supplied PRD before coding. Use the existing Expo frontend, not the incomplete legacy Vite scaffold.

Begin with Milestone 0: install the locked mobile dependencies, run typecheck and web export, verify native SDK compatibility with Expo Doctor, inventory current routes, and get a phone development preview working. Report actual commands/results. Ask whether the target phone is Android or iPhone and guide account/project configuration only when needed.

Next implement a complete Google sign-in/session/profile journey using a Firebase development project and emulator-tested rules. College email verification is separate from Google sign-in. Then implement college selection, private ID upload, pending approval, creator-scoped VP review and membership assignment. Do not migrate every feature simultaneously.

## Required product rules
- Student identity: original name/phone/ID photo are private verification data; public username/avatar/profile are separate.
- Group creator becomes permanent VP. Maximum three VPs per college group including creator. Only creator appoints/removes delegated VPs; use atomic backend transactions and concurrent promotion tests.
- Tribes: topic-based conversations, initially travel, movies/stand-up, study, college gossip and other configured campus interests. College membership gates access.
- Personal DMs use an audited protocol/SDK with device-owned private keys; VP tools have no message-content access. Select protocol and multi-device/recovery approach before implementing DMs.
- Profile/DNA cards hide category labels until double-tap/long-press; retain accessible Reveal control.
- Preserve doodles, school illustration, animations and reduced motion. Student palette cream/yellow; VP interface purple/white.
- Clubs opens a Coming soon page; full clubs/positions/rosters are later work. Clubs entry points have been restored in this package.
- Onboarding six-question demo is not a scientific personality assessment. Later full category/tag/question content must be populated from approved requirements.

## Delivery discipline
Maintain the checklist, add permissions/validation/error states with each remote feature, keep UI sample mode clearly separate, avoid secrets in code and keep logs free of ID images/private messages. Commit each working milestone locally. No cloud deployment or paid service activation without explicit authorisation.
