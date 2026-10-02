> The creator branch is now expanded. See **ADMIN-GUIDE.md** for its current onboarding and portal routes; legacy EntryAdmin routes delegate to these pages. Student onboarding below remains current.

# VibeCheck — entry, verification and college onboarding

This source extends the existing React Native / Expo / TypeScript app. All earlier Profile, DNA, Discover, connections, friend rounds, six topic Tribes, Duel and Settings screens remain included. No live authentication or backend is claimed in this milestone.

## Run the source

```bash
npm ci
npm run web
# Or start the mobile development server:
npm start
```

Use a compatible Expo Go client or development build for the project’s Expo SDK 57. The image-picker permission text is configured in app.json. Native camera/photo picker needs device testing; browser photo selection was exercised. Android audio recording permission is explicitly disabled because this flow uses photos only.

```bash
npm run typecheck
npm run export:web
npm run test:onboarding
```

Browser tests use Playwright Chromium. Install it with `npx playwright install chromium`, or set CHROMIUM_PATH to an available Chromium executable. Source ZIP excludes node_modules and exports; install dependencies before running.

## Decisions accepted in this conversation

- Google account entry plus college-email OTP verification screens.
- Six onboarding Vibe questions supersede the earlier ten-question PRD count.
- The PRD has no literal question bank; six questions were authored around its mood, interests, personality, habits and values scope. They are stored in src/features/onboarding/data/onboarding.ts, separate from founder icebreakers and all previous DNA/Duel packs.
- The first creator of a college group owns that group’s admin role. Choosing Admin does not grant privileges over an existing college. This supersedes the older platform-approved VP application proposal.
- College groups represent institutions. Travel, Movies, Study, Gossip, Coding and Sports topic Tribes live within the college experience.
- Reference artwork is recreated as editable SVG, using existing theme tokens. This is not a raster cutout of the supplied reference.

## Connected route inventory

| Area | Route(s) | Behavior |
|---|---|---|
| Splash | EntrySplash | Shapes, V/peace hand, C/finger hand, wordmark, tagline; about three seconds; skippable; restores saved stage. Reduced motion uses static completed logo. |
| Intro | EntryWelcome, EntryIntro | Founder mascot, welcome, connection message; existing-UI exploration shortcut. |
| Icebreakers | EntryIcebreakers | Two funny creator questions; unscored, not saved as Vibe answers. |
| Roles | EntryRole | Student joins; creator creates their own group. |
| Sign-in | EntrySignIn, EntryAlternative | Google preview Sheet; email/phone validation alternatives; no passwords, tokens or Google access. |
| Email verification | EntryEmail | College email and six-digit code form; errors; resend cooldown; explicitly visible sample code 246810. No email delivery. |
| College discovery | EntryColleges, EntryGroup, EntryMissingCollege | Search, clear, Pune filter, empty recovery; three bounded sample colleges; requirements; creator fallback. |
| ID verification | EntryID, EntryConfirm | Native camera/browser gallery, image removal/replacement, sample ID, photo preview; legal name, phone, student number, branch; review consent; inline validation. |
| Request states | EntryPending, EntryRejected, EntryApproved | Local waiting status survives reopen; sample decision Sheet; rejection reason and resubmission; approval celebration. |
| Profile | EntryHype, EntryProfile, EntryAvatar, EntryProfilePreview, EntryCreated | Public name, username, optional bio; nine canonical avatars; own photo preview; editable identity card; created confirmation. |
| Vibe test | EntryVibeIntro, EntryVibeQuestion, EntryVibeResult | Six required four-option questions; previous/next; saves each answer before advancing; direct answer-to-tag summary; no invented compatibility percentage. |
| College entry | EntryHome | Links to existing Tribes, Discover, Profile, Duel and Settings. |
| Creator branch | EntryCreateGroup, EntryAdmin, EntryAdminReview, EntryAdminSettings | Validated college name/city/email domain; known duplicate sample-name rejection; local creator group; sample review with confirmation and rejection reason; group details. |
| Help/legal | EntryHelp, EntryPolicies | Verification help and explanatory privacy preview; no fabricated final legal policy. |

The app registers 31 entry/onboarding routes (including the six-question shared route and the alternative sign-in shared route). Route names are declared from the EntryScreens exports in App.tsx. Selecting an older preview from the welcome screen persists the explicit Profile exploration destination. Profile includes Open onboarding preview to return to the entry journey.

## Code ownership

| File | Responsibility |
|---|---|
| src/features/onboarding/data/onboarding.ts | College catalogue, founder prompts, six Vibe questions and answer tags. |
| src/features/onboarding/state/Onboarding.tsx | Validated versioned progress, serial persistence, draft fields, loading/busy/failure state. |
| src/shared/components/EntryArtwork.tsx | Editable logo hands, hoodie mascot, college/ID/hourglass/mail/value stickers, geometric doodles. |
| src/shared/components/EntryUI.tsx | Entry frame, shared labelled field/error adapter, link and explanatory card. Reuses existing Frame, Action, PrimaryAction and Sheet. |
| src/features/onboarding/screens/EntryScreens.tsx | All connected entry, student, creator, recovery and help pages. |
| src/shared/components/Artwork.tsx | Canonical Avatar extended from three to nine choices; reused by existing Profile. |
| App.tsx | Provider placement and route registration; entry splash is now startup. |
| app.json | Camera/photo permission descriptions and no audio permission. |
| tests/onboarding.cjs | Full student/creator journeys, persistence, actual browser image selection, failure/retry, validation, narrow/keyboard and accessibility checks. |
| tests/onboarding-preview.cjs | Captures actual animated splash and connected screen walkthrough. |

## Persistence and privacy boundaries

`vibecheck.entry-preview.v1` persists only safe local progress: selected sample college/creator group, preview verification and decision flags, six answers, chosen public username/name/bio/avatar and sample admin review outcome. Fields validate on restore; invalid saved data resets to recovery with a readable notice. Writes are serialized and commit before advancing. Failed writes retain drafts; duplicate clicks do not create multiple operations.

Email, phone number, legal verification name, student number, branch, ID image and profile-photo URI stay in provider memory. They are not sent, logged, or stored in AsyncStorage. Reopening before ID submission requires recapture; pending requests need only their saved sample status. Public display name/bio are deliberately saved after the user confirms profile choices. Entering the college preview writes the existing canonical profile record, then saves completed onboarding, and clears private session fields. These local operations are idempotent and retryable, but do not represent a server transaction.

Photo preview is deliberately session-only; the chosen avatar is the saved fallback. Real profile photos need a storage uploader and a validated server URL. ID images have a 5 MB cap when file size is available and an allowed-image MIME check; no OCR extraction is invented. Browser metadata is not a server validation boundary.

## Backend connections still needed

1. Google OAuth/Firebase Auth and session restoration; alternatives only if supported by the eventual auth configuration.
2. Institution-owned approved email domains, real OTP delivery, expiry, rate limits and server verification. Sample college domains in this catalogue are illustrative, not an authoritative allowlist.
3. Atomic college-group creation with a server-assigned creator UID and duplicate prevention; creator-only rules on that group, not client role toggles.
4. Private ID storage, explicit retention/deletion policy, consent and access auditing; validation/scan limits on the server.
5. Membership request state machine, idempotent submit, authorized admin approval/rejection, reasons and notifications.
6. Public username uniqueness, profile-image storage and private/public field separation.
7. Production route guards enforced from authenticated server state. Preview flags/local storage provide no authorization.
8. Bind Home/Tribes/Discover to approved college ID; current catalogues remain labelled fictional samples.

## Verification scope

UI tests exercise real browser interaction, actual photo selection, save failure/retry, OTP/form errors, rejected/resubmitted/approved samples, interrupted quiz, public profile integration, creator duplicate checks and sample review, accessibility and a 320 px viewport. Native exports compile Android and iOS bundles; they are not installable APK/IPA builds or proof of native camera operation. No device testing or live OAuth/OTP delivery is claimed.
