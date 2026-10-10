# DNA catalogue: Stage A and B

## Stage B: local private persistence and sharing

Stage B uses the trusted Auth/Firestore/Functions emulators on
`demo-vibecheck-local` only. Development mode explains that the undeployed cloud
DNA service is unavailable; it never substitutes preview data. Preview remains
session-only. Stage A notes below describe the original imported UI milestone.
See STATUS.md for actual verification results; native testing remains pending.

### Data and permission boundaries

- `colleges/{collegeId}/privateDNA/{uid}`: owner UID, college, catalogue version,
  global revision, private response map, category progress, highlights, timestamp
  and the latest 32 idempotency receipts. Answers carry question/version, state,
  option IDs, plain text/Other, visibility, revision and timestamp. Unanswered
  means absent; skipped responses have no answer payload. Progress is computed
  by the trusted validator, never personality strength.
- `colleges/{collegeId}/sharedDNA/{uid}/answers/{questionId}`: a separate,
  explicitly shared answer projection. No neighbouring private answers, receipt
  digests, verification fields or private record are exposed. Publishing and
  deleting the projection occur atomically with the owner's visibility update.
  Connection audience projections carry per-pair acceptedAt consent generations;
  Firestore clients cannot read these projections directly.
- `colleges/{collegeId}/dnaHighlights/{uid}`: only the owner's explicitly chosen
  zero-to-four stable tag IDs and scope/version/timestamp. Public-profile
  documents remain unchanged and contain no raw DNA answers.
- Canonical private reads require authenticated ownership and approved student
  membership. Other students, other colleges and VPs are denied. College-shared
  answers require both users to have approved student membership and completed
  onboarding in the same college and neither may have blocked the other.
  Connection-shared answers are callable-only:
  both users must remain eligible and their canonical connection must currently
  be accepted, with no block in either direction. All client writes and private
  collection lists are denied.
  Trusted handlers authorize membership and relationship state on every read.

`saveDNAAnswer`, `saveDNAHighlights` and `shareDNAAnswer` infer owner from Auth,
reject undocumented fields and validate supported catalogue/version, known IDs,
distinct choices, skip states, exclusive options, selection and Unicode text
limits. Only answered `future.q01` requires seven of ten. The importer generates
the backend JSON and CommonJS validator from the canonical JSON/mobile typed
validator; tests reject drift rather than maintaining a different server model.

`readSharedDNA` returns controlled college projections or a label-only response
for explicitly shared accepted-connection answers. It checks owner and reader
eligibility and the canonical accepted connection inside a transaction. An
answer shared to connections stores the acceptedAt timestamp for each eligible
pair. Removal immediately denies later reads; a new acceptedAt after reconnect
does not match the old consent, so the owner must share again. This grant map is
bounded to 100 accepted connections per answer; sharing fails closed above that
limit. Discover exposes answers only from an accepted-connection detail route,
never from list cards or public profile summaries.

### Save, sharing and lifecycle

Owner screens load server-confirmed state; cache-only, malformed, unavailable
and denied reads have explicit Retry feedback. Save/Skip/highlights wait for a
successful callable acknowledgement before navigation or Saved feedback. Drafts
remain editable after failed saves. Duplicate taps are bounded, retries retain
an operation ID, and stale global revisions fail with Reload latest instead of
overwriting another session. Idempotency receipts are bounded to 32 operations;
older stale retries fail closed rather than silently rewriting newer state.

Sharing is per saved answered prompt, confirmed in the existing accessible
Sheet. Private is the default. College and current accepted connections are
separate audiences; switching or returning to private atomically replaces or
deletes the projection and grant map. Accepting a connection never changes DNA
visibility. Saving or skipping an answer resets sharing to private; the owner
must explicitly share again. Revocation removes future server reads; it cannot
recall content already seen or copied. Membership revocation blocks owner and
shared reads immediately through rules/callable checks, while the existing
session guard removes student navigation. It does not delete historical
records or revoke membership through client state.

The scoped provider unsubscribes listeners and clears drafts, response/highlight
state and retry operations on logout/account changes/revocation and unmount.
Late acknowledgements cannot navigate or populate a different account. There
is no new private-answer AsyncStorage/localStorage persistence; Firestore uses
the existing in-memory client cache, and cached snapshots are never accepted as
confirmed owner state. Saved records remain on the emulator for subsequent
sign-in. Unsaved edits are not restored after browser refresh.

### Windows emulator demonstration

From the repository root, confirm Java/Node and start local emulators:

```powershell
node apps/mobile/node_modules/firebase-tools/lib/bin/firebase.js emulators:start --project demo-vibecheck-local --only auth,firestore,functions
```

In a second terminal, from `apps/mobile`:

```powershell
$env:CHROMIUM_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
npm run test:dna-emulator -- --reuse
```

The runner builds a fresh explicit emulator export with dotenv disabled and
clears Metro transforms to avoid accidentally testing an older preview export.
It runs the DNA trusted/rules tests, prepares only dedicated synthetic DNA
fixtures, and runs the browser journey. Use `npm run test:dna-emulator` without
`--reuse` when those emulator ports are free and the runner should own them.
Never replace the demo project with the real development project.

After tests, serve the exported demo from `apps/mobile`:

```powershell
python -m http.server 8097 --directory dist --bind 127.0.0.1
```

Open http://127.0.0.1:8097. Synthetic accounts:
`dna-student@demo.vibecheck.test`, `dna-other@demo.vibecheck.test`, and
`dna-vp@demo.vibecheck.test`; emulator-only password `SyntheticDNA-2026!`.
These memberships are explicitly issued by the demo fixture seeder, and the
two student profiles/six-question intros are prepared through existing trusted
callables. They are not real college approvals or Google verification. Select
DNA DEMO CAMPUS when college selection appears after signing in.

Use Profile → My Vibe DNA → Lab → a category. Save an answer or Skip; choose
highlights through Explore Tags. Refresh, sign out/sign in and revisit to
confirm saved state. Reopen a saved answered prompt, confirm college sharing,
then Make saved answer private. Other and VP accounts must not see canonical
private answers. Automated denial checks use Firestore rules and authenticated
browser REST reads, without printing tokens.

The fixture seeder's `--reset-dna` resets only these dedicated DNA demo records.
For persistent manual demonstrations, rerun it without that flag. The test runner
uses the reset flag for repeatability. Existing unrelated emulator data and
processes are preserved. Historical global-clear suites are not run against a
user's reused emulator; relevant DNA rules are tested with dedicated fixtures.
No cloud configuration/data/rules deployment, billing or native build is involved.

## Content and scope

Canonical draft: `docs/content/dna-catalogue-v1/VibeCheck_DNA_Catalogue_v1.json`.
Run `npm run import:dna-catalogue` in `apps/mobile` to byte-copy it into
`src/features/dna/data/catalogue.v1.json`. Tests verify the mirror; edit the
canonical source and reimport. There are 28 categories, 290 prompts (204
structured, 86 written), 280 suggested tags and 23 searchable pools with 263
named entries. The JSON has **five** clusters, despite the handoff's suggestion
of six. Identities awaiting editorial review remain a release limitation.

Stage A uses account-scoped **session memory only** in preview, emulator and
development modes. Back/revisiting resumes drafts while mounted; refresh clears
catalogue drafts, answers and highlights. Status says kept for this session,
never server-saved. Development explains cloud saving is unavailable. No answers
or highlights are uploaded or published. Existing persisted six-question intro,
authentication/membership gates, SDK and cloud configuration remain unchanged.

## Existing routes

| Route | Destination |
|---|---|
| Lab, Categories, DNAWeb, DNAOverview, DNACategoryView | Search/filter categories and five-group navigation web |
| Category | Description, optional prompts and answered/skipped progress |
| Questions | One prompt; Previous, Skip, Next and validation/recovery controls |
| Result | Answered/skipped coverage only, without scores or raw responses |
| ProfileDNA, DNAMini, ProfilePeek | Owner web and explicit highlights |
| ExploreTags | Search/select zero to four suggested highlights |

Routes retain Profile ownership. Browsing retains tabs; active `Questions`
hides them. Existing names and legacy coding/movies aliases remain available.
Older sample tools/data remain intact; no sample answers become catalogue
answers. The five tabs, Profile Duel, doodles and shared reduced-motion controls
are preserved. Web labels reveal by double-tap/long-press or accessible Reveal.
Profile shows zero to four chosen labels, never automatic favourites or answers.

## Validation and privacy

- Every prompt is skippable; skipped/answered/unanswered are distinct. Resolved
  includes skips and does not mean a complete personality assessment.
- Only `future.q01` requires exactly seven of ten when answered. All other
  multi-select limits are maximums, allowing fewer choices.
- IDs, versions, distinct choices, option references and limits are validated.
- Named pools search labels/aliases with bounded lists and Show more. Other
  stores separate text. None/Prefer not to say cannot combine with names/Other.
- Written/Other text is plain text, at most 400 Unicode code points. Appearance
  is style/confidence; favourites and coverage have no invented personality score.
- Memory is scoped by mode, UID, college, auth phase and role. Scope changes
  clear drafts/highlights; stale session revisions reject overwrites. Client
  controls do not replace trusted backend authorization.

## Windows checks and manual preview

From `apps/mobile`:

```powershell
npm run test:dna-catalogue
npm run typecheck
npm run test:navigation
npm run test:auth-routing
npm run test:firebase-config
$env:EXPO_PUBLIC_FIREBASE_MODE = 'preview'
npm run export:web
$env:CHROMIUM_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
npm run test:dna-catalogue-ui
Remove-Item Env:EXPO_PUBLIC_FIREBASE_MODE
```

Use the actual installed Chrome path. The browser test serves the fresh preview
export on 127.0.0.1:8096. It covers ownership/hidden tabs, Back/resume, exact-seven,
skips, names/exclusive choices/Other, text limits, offline local editing, reload
clearing, explicit highlights, no raw Profile answers or remote catalogue calls.
Five Axe scans include 320px Profile/written prompts with reduced motion.
This is browser preview verification, not backend persistence or native testing.

For manual inspection, use `python -m http.server 8096 --directory dist --bind
127.0.0.1`, open http://127.0.0.1:8096, choose Explore existing UI, then Profile.
Open My Vibe DNA, reveal groups, browse a category and try Skip/Next/Back.
Future prompt 1 rejects six choices, accepts seven, and remains skippable.
Explore Tags permits zero to four highlights. Refresh clears Stage A memory.

Historical Lab/profile-flow/dna-extra suites contain old sample expectations;
fixture migration remains pending, not evidence for the new catalogue.
Connected-account expanded-DNA logout/switch/revocation integration remains
pending for Stage B; current checks cover scope reset structure only.

## Separate Stage B

Private persistence, trusted validation/authorization, network retry/revisions,
sharing and revocation require separate implementation/tests on
`demo-vibecheck-local`. Nothing is deployed. Matching, scoring, full VP tools,
cloud rollout, native phone/session persistence and real Google verification
remain pending.
