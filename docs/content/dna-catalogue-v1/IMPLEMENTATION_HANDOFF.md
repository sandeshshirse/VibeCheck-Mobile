# VibeCheck DNA catalogue — implementation handoff

This package is a full content draft for the current Expo app. It does not replace the application or add a backend. No cloud services, credentials, billing or membership rules are changed by these files.

## Files

- `VibeCheck_DNA_Catalogue_v1.md`: all 28 categories, 290 prompts and choices, suggested tags and research references.
- `VibeCheck_DNA_Catalogue_v1.json`: importable data with stable category, question, option and tag IDs; searchable named-option pools; selection and visibility policies.
- `VALIDATION.json`: content checks only. These are not app, emulator, accessibility or native tests.
- `IMPLEMENTATION_HANDOFF.md`: staged coding instructions and acceptance criteria.

## Product decisions

The current six-question introductory onboarding stays intact. The expanded catalogue belongs in the existing DNA/category journey after onboarding. Users choose categories and can resume later; never ask all 290 questions at signup.

Love and Friendship have 15 questions each: 11 structured and four written. Other categories have ten: seven structured and three written. This gives 204 structured and 86 written prompts overall. A structured question can be single-choice, bounded multi-choice or a searchable named-options picker. It is not necessarily a public profile tag.

Only `future.q01` asks for exactly seven of ten choices when answered. All other multi-select rules specify a maximum. Every question can be skipped, including Future Self; skipped and answered states are distinct.

Profile keeps the existing DNA web and at most four user-chosen highlights. Category details show category information and the owner's progress. Raw responses are private by default. Another user sees only answers the owner has explicitly shared with the permitted audience. Revoking sharing removes them from future reads; do not persist private answers in public profiles or exports. VPs do not receive access to students' private DNA answers.

The web must not invent personality percentages from favourites or answered counts. A category navigation web can show progress if clearly labelled as progress. Any future scored radar needs an independently specified, transparent scoring model. Grouping the 28 categories into the six catalogue clusters can reduce crowding; preserve the existing artwork and navigation while making that decision.

Named creators, artists, athletes and parties are optional interests/preferences. Watching a creator does not imply agreement. Sensitive choices are excluded from automatic highlights and matching. Named lists are curated, not ranked or exhaustive. JSON distinguishes source-backed names from identities still awaiting release review. “Shyam Sharma” is unresolved until an exact channel/profile is supplied.

## Suggested repository placement

Adapt to the actual current repository; do not overwrite whole feature directories or use historical Vite source files.

| Purpose | Suggested location |
|---|---|
| Versioned catalogue | `apps/mobile/src/features/dna/data/catalogue.v1.json` |
| Types and validation | `apps/mobile/src/features/dna/data/catalogue.ts` |
| Catalogue UI | Existing DNA feature screens/components |
| Private answer service | Existing Firebase service layer, following repository conventions |
| Trusted validation | Existing backend/functions modules |
| Behaviour documentation | `docs/architecture/DNA_CATALOGUE.md` |

Avoid separate inconsistent client/server copies of the same catalogue. Use one canonical version with a deterministic build/import step if the two runtimes need different locations.

## Stage A — import and owner-facing UI

1. Inspect repository guidance, current DNA routes, onboarding and tests. Import the draft without changing Expo SDK, authentication or membership gates.
2. Validate IDs, counts, option references and selection rules. Keep labels separate from stable IDs.
3. Connect category browsing to existing DNA routes. Show title, description, question count, saved progress and optional participation. Use one question at a time with Back, Skip, Next and save/error status.
4. Render names through searchable pickers. “Other” uses separate text; “None” and “Prefer not to say” cannot be combined with named choices. Avoid giant chip walls.
5. Written responses are plain text with a 400-character limit. Keep humour warm; do not turn shyness, looks, beliefs or listening style into insults or diagnoses.
6. Keep the five student tabs, compact profile and existing doodles/animations. No duplicate navigation entries, onboarding replacement, matching or VP editor in this stage.

## Stage B — private persistence and explicitly shared views

Implement and test on `demo-vibecheck-local` before considering deployment.

Persist owner UID, college scope, catalogue version, question ID, selected option IDs or text, response state, visibility, timestamps and a revision token. The trusted backend validates authenticated ownership, approved college membership, known IDs, distinct selections, character limits and supported versions. Do not accept role/owner/college changes supplied by the client.

For each question, distinguish unanswered, answered and skipped. Category states are `not_started`, `in_progress` and `resolved`; resolved may include skipped questions. Display answered coverage separately. A save acknowledgement is required before showing “Saved”. Handle interrupted requests, retries, stale revisions and account changes without overwriting another account's drafts.

Private canonical answers must not become readable through college-profile queries. Use a separately controlled shared projection or equivalent server-filtered response for explicit sharing, and test revocation. Do not fetch private documents and merely hide fields in the UI. Public profile highlights are selected by the user rather than generated from every answer.

On logout/account switch, unsubscribe listeners and clear user-specific drafts, caches and navigation. On revoked membership, stop college-scoped access. Missing/error/loading membership state cannot grant access.

Future romantic discovery needs a separate eligibility and mutual opt-in design. This content pack does not implement matchmaking, E2EE chat, age verification or any psychological assessment.

## Required acceptance checks

- 28 categories; 290 unique question IDs; correct per-category counts; all referenced pools exist; unique stable option/tag IDs.
- Exactly seven distinct choices accepted for `future.q01`; six/eight rejected. Other multi-select questions accept one through their maximum, never require seven.
- Unknown IDs, duplicate IDs, invalid text length/type, incompatible catalogue versions and invalid exclusive-choice combinations rejected by the trusted validator.
- Skip/resume/reload, interrupted save, retry and stale edit handling. No false saved/completed messages.
- Owner-only private responses; denied unauthenticated, other-user and cross-college access; VP cannot read private DNA responses.
- Shared answer read limited to the chosen audience; non-shared fields excluded; revocation tested; no private text in profile lists or logs.
- Logout/account switch and membership revocation clear old state and prevent stale screens from granting access.
- Searchable pools and long questions work on narrow screens, keyboard access, screen readers and reduced-motion settings.
- Run relevant existing typecheck, web build, navigation, auth-routing, Firebase configuration and emulator suites. Keep native verification pending until an actual device test.

## Paste into Codex for Stage A

```text
Continue from the current repository, preserving existing commits and working changes. Read repository instructions and STATUS.md/CHECKLIST.md first.

Use the attached VibeCheck DNA catalogue package as the content draft. Start with Stage A from IMPLEMENTATION_HANDOFF.md: import and validate the 28-category catalogue, then connect it to the existing owner-facing DNA/category UI. Inspect actual files and routes before editing. Preserve the existing six-question onboarding, five student tabs, UI theme, doodles and animations.

Only future.q01 requires exactly seven of ten when answered. Every prompt is skippable. Other multi-select limits are maximums. Profiles show the DNA web and zero to four user-selected highlights, never an automatic raw-answer dump. Named option pools must be searchable. Appearance is style/confidence; favourites must not become invented personality scores.

Do not publish raw answers, add matching, expand VP access, modify authentication/membership guards, upgrade/downgrade Expo or deploy to Firebase. Stage B private persistence/sharing is a separate next slice after Stage A checks pass. Keep demo and cloud modes isolated.

Run meaningful catalogue and UI/navigation checks plus typecheck and web export. Document results and limitations in STATUS.md and CHECKLIST.md. Commit only after checks finish. Do not claim native phone verification.
```

## Later decisions

Before Stage B, confirm the final persistence schema against the repository. Before matching, specify eligible input fields, consent, comparable coverage and how a result is explained. Before release, review pending named identities, translations, moderation and retention. These decisions do not block importing this draft or testing owner-facing navigation locally.
