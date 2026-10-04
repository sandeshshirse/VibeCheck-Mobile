# DNA catalogue: Stage A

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
