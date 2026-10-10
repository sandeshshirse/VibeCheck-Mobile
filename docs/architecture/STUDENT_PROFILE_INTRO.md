# Persistent student profile and introductory Vibe test

Implemented locally against `demo-vibecheck-local`, using existing Expo screens and trusted Functions handlers. Cloud services and revised rules are **not deployed**. Development mode reports an unavailable profile/test service rather than accepting preview completion. Native persistence and real Google sign-in remain pending.

## Gate and storage

Approved student membership is necessary but does not complete onboarding. Server-confirmed progress routes to profile creation, Vibe introduction, the next unanswered question, summary confirmation or Home. Cached/offline, denied, invalid and loading records cannot open tabs. Membership revocation supersedes completion. VP routing remains separate. Listeners and UID-scoped providers clear account state and navigation on logout/account switching.

| Record | Contents and permissions |
| --- | --- |
| `usernames/{username}` | Global UID reservation; backend-only, no client reads/writes. |
| `colleges/{collegeId}/publicProfiles/{uid}` | Username, deliberately chosen public display name, bio, `preset-N` avatar, empty shared traits. Direct Firestore `get` is owner-only for an approved student; direct list and peer reads are denied. Discover callables authorize eligible same-college peers and return a field allowlist. Backend transactions write profiles after reserving the username. No email, phone, ID, verification name or answers. |
| `colleges/{collegeId}/studentOnboarding/{uid}` | Profile setup, private answers, revision, summary, completion. Approved student owner get only; no client list/write or VP access. |

`saveStudentProfile` checks membership inside the same transaction as global username reservation and publication. Per PRD, usernames use **4–20 lowercase letters only**; display name is 1–40 characters, bio at most 140, preset avatar 0–8. Conflicts return `already-exists`; same-owner retries are safe. Username changes and photo uploads are deferred. Profile's existing edit sheet saves display name, bio and avatar. Expanded interests remain preview-only.

`saveIntroVibeAnswer` validates version, question/option IDs, sequential order and expected revision. Identical retries are idempotent; stale conflicting changes return `aborted`. Each acknowledged answer persists privately. `completeIntroVibe` requires all six saved answers and writes completion transactionally. Local navigation or preview completion cannot bypass the gate.

## Catalogue and scoring

The PRD describes an intro test but supplies no question bank. Its older ten-question count is superseded by the user's explicit six-question milestone. Reused all six existing authored questions from `apps/mobile/src/features/onboarding/data/onboarding.ts`; **no proposed additions**:

1. Go-to mood (`mood`).
2. Interests (`interests`).
3. Preferred hangout (`hangout`).
4. Supporting a stressed friend (`support`).
5. Group role (`team`).
6. Friendship priorities (`friendship`).

Versioned definitions are `backend/functions/src/intro-vibe.json`, mirrored in mobile; tests check equality. Each option contributes one existing descriptive tag. Count occurrences, sort descending by frequency, retain first question appearance for ties. Produce “Your six choices highlight …”, tag counts, `answeredCount: 6`, version `intro-v1` and **empty `completedCategoryIds`**. Summary stays private and does not populate shared traits.

These are six self-reported preferences, not validated psychometrics, compatibility or a full assessment. No percentage or full DNA completion is inferred. Approved expanded 24-category/tag/question content remains pending. Matching, Duel, chat and full VP tools are outside this milestone.

## Demonstration

Use [ONBOARDING_LOCAL_DEMO.md](ONBOARDING_LOCAL_DEMO.md) for Windows commands and synthetic accounts. After approval create a profile: `campusfriend` is reserved by a separate fixture for conflict handling. Choose another lowercase username, complete six questions, save summary and enter Home. Refresh resumes committed work. Logout clears local state and later sign-in restores server results.

The runner exports emulator-mode web and runs actual Auth/Firestore/Functions tests plus Chrome. Tests/fixtures refuse other projects. Local rules now deny direct public-profile writes so global username reservations cannot be bypassed. Deployment requires separate authorization; real development configuration is unchanged.
