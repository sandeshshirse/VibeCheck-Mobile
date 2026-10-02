# VibeCheck repository instructions

Read START_HERE.md, STATUS.md, CODEX_HANDOFF.md and the relevant docs before editing. Current user instructions override older reference documents.
Preserve the established SVG doodles, tokens, typography and student/VP visual identities. Reuse shared controls and motion/reduced-motion behaviour. No sweeping redesign or frontend rewrite.
Canonical app is apps/mobile; docs/reference/legacy-web-scaffold is historical configuration, not another runnable app.
Work one verified journey at a time. Keep STATUS.md and docs/implementation/CHECKLIST.md current. Run appropriate type/build/UI or emulator tests and describe limitations honestly.
Never claim sample identity, local state, demo role toggles, sample charts or local messages are production authentication or live delivery.
Creator VP cannot be demoted or removed; max three VPs including creator. Enforce atomically on server; client permissions are presentation only.
College memberships are server-issued. Separate public profile from private verification information. Enforce college isolation.
VPs never decrypt/search/export personal DMs. Do not implement homemade crypto or label Firebase transport/storage encryption E2EE.
Do not copy legacy permissive rules into active backend config. Do not deploy or link billing unless explicitly authorised. No credentials in source, logs, messages or preview artifacts.
Use the preserved mobile lockfile. Verify current official SDK documentation before selecting new integrations. Do not add microservices/Kubernetes solely to imitate a large company.
