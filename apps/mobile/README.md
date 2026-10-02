# VibeCheck — Student app + VP control panel

A runnable React Native + Expo + TypeScript project with React Navigation. This is the connected UI milestone of the mobile rebuild. The source files supplied earlier were Vite configuration and documentation; they are preserved outside this new project.

The newest update adds the reference school doodle, branding drafts/publishing, 22 linked branding/group-management pages and group-specific student controls. See [BRANDING_GROUPS_GUIDE.md](BRANDING_GROUPS_GUIDE.md).

The previous milestone adds a separate purple/white Vice President control panel. Start with [VP_CONTROL_GUIDE.md](VP_CONTROL_GUIDE.md) for the 28 new connected pages, creator protection, three-seat limit, delegated permissions, campus DNA publication and backend boundaries. Existing onboarding and student flows remain included.

## Run

Node 22.13+ and npm are required. Unzip, open this folder, then:

```sh
npm ci
npm run web
```

The browser preview uses the same React Native components as the mobile screen. For native development:

```sh
npm start
```

Use an Expo Go/development client compatible with SDK 57. An Android emulator requires Android Studio; iOS simulator requires macOS and Xcode. This ZIP contains source, **not an installable APK/IPA**.

A prebuilt browser preview is included in `dist/`. To view without installing npm packages:

```sh
python -m http.server 8081 --directory dist
```

Open http://localhost:8081. Opening index.html directly from the filesystem will not load absolute asset paths correctly.

## Implemented

- Cream paper, yellow accents, lavender/mint cards and condensed headings.
- Permanent offline SVG doodles and illustrated avatar; three shirt-colour choices.
- Slow floating doodles, entrance animation and button compression. Device reduced motion is respected; settings can pause decorative motion.
- Edit name, headline, bio and avatar. Close cancels; Save validates and persists the preview on the device. Storage failure preserves the draft and permits retry.
- Select up to six interest tags and persist them.
- Six connected DNA Lab pages: Lab home, expanded web, category search, tag/interest selection, question round and recap.
- Four sample categories: Friendship, Coding, Movies and Food. Each has eight tags and three questions.
- Pick up to six tags per category. Save tags alone or continue into a round. Answers save after Next/Skip; completed questions resume after leaving.
- Shared motion settings, slow avatar float, page entrances, question transitions and button springs. Background/inactive Lab loops stop.
- Detailed spiderweb cards hide category icons and names by default. Long-press or double-tap reveals categories, with a visible keyboard-accessible Reveal control. Revealed rows show declared interest; answers do not generate a scientific personality score.
- Friend rounds and optional campus leaderboards are explicitly marked as future work.
- Safe-area layout, fixed navigation, content scrolling, app-owned sheets, keyboard focus and touch labels.
- Discover opens from the Profile navigation. Four fictional students, combined search/college/interest filters, full student profiles and a local outgoing-request list are connected.
- Request previews persist and can be cancelled. Incoming samples can be accepted/declined (with Undo); accepted samples appear in mutual friends. Nobody receives real notifications.
- Other future tabs are explicitly marked Soon and do not pretend to navigate.

## Source map

- `App.tsx`: fonts, safe areas, React Navigation and web accessibility baseline.
- `src/features/profile/screens/ProfileScreen.tsx`: Profile and its local edit/settings/tag states.
- `src/features/dna/screens/LabScreens.tsx`: connected Lab routes and interactive interest web.
- `src/features/dna/data/lab.ts`: stable sample category/question IDs.
- `src/features/dna/state/LabState.tsx`: validated versioned local data and shared motion setting.
- `src/shared/components/Artwork.tsx`: bundled vector avatar, icons and doodles.
- `src/shared/components/Primitives.tsx`: shared action, heading and sheet primitives.
- `src/shared/theme/tokens.ts`: canonical palette, typography and radii.
- `src/features/profile/data/profile.ts`: typed sample data, tag catalogue and validation.
- `DESIGN.md` / `UX-CONTRACT.md`: durable design and behavior decisions for later pages.
- `qa/`: screenshots and actual verification evidence.

## Verification

```sh
npm run typecheck
npx prettier --check App.tsx index.ts src tests
npm run export:web
npx expo export --platform android --platform ios
npx playwright install chromium
npm run test:ui
npm run test:lab
npm run test:discover
npm run test:connections
```

The UI test uses Python 3 to serve the exported browser build on port 8081. Set `CHROMIUM_PATH` only if using an existing compatible browser executable. The test covers save/reload, validation, cancellation, modal keyboard focus, six-tag limit, DNA return, motion settings, storage failure, narrow screens and automated accessibility.

Native JavaScript/Hermes bundles were exported for Android and iOS. **No physical device, emulator, signed app build, native screen reader or native virtual keyboard was tested in this environment.** Browser accessibility automation is useful evidence, not a complete accessibility certification.

## Data and release boundary

All initial identity text, counters, college, traits and DNA values are sample data. Changing tags does not calculate a scientific personality or compatibility score. Edits are stored only in local AsyncStorage and are not encrypted personal account storage. No auth, matching algorithm, backend, API credentials, analytics, push notifications, E2EE or store deployment is connected. The spiderweb is decorative vector artwork in this prototype; it does not infer personality from private answers. These are later milestones, not represented as completed by this profile preview.

Motion pause is session-only. Saved sample profile edits survive reload. A future backend adapter should replace local preview persistence with real authorized profile operations and clear separation of public/private data.

SDK versions were resolved against Expo 57's bundled compatibility table and are reproducible with package-lock.json. Official SDK release reference: https://expo.dev/changelog/sdk-57.

Fonts are supplied by the Oswald and Space Grotesk npm packages under their bundled SIL Open Font License. Doodle artwork is authored directly as source SVG in this project.

Category changes save only when you choose Save tags or start a round. Going back discards unsaved category changes. No data is uploaded. This preview must not store sensitive political, relationship or health information. Adding future catalogue entries requires stable IDs and explicit migrations before replacing this local adapter with a backend.

Discover code: src/features/discovery/screens/DiscoverScreens.tsx, src/features/discovery/data/students.ts and src/features/connections/state/Connections.tsx. The shared corrected spiderweb is in src/shared/components/DNACard.tsx. Request records are a local list of sample IDs; all real friendship authorization, blocking and privacy operations require a backend in later work.

## Mutual-friend milestone

Open Discover → Requests for incoming samples (Zoya and Dev). The pending count opens Sent. Accept a sample to populate My mutuals; decline removes it and offers a screen-local Undo. Friends supports combined name/interest search and college filter, profile navigation and confirmed connection removal. Existing v1 outgoing previews migrate into the new versioned v2 record without duplicates or overlapping states.

Explore a round from a mutual friend to select one of four sample categories and review the intended 10-question/private-answer flow. No multiplayer session, live answer syncing, score or leaderboard exists yet. New code: src/features/connections/screens/ConnectionsScreens.tsx and src/shared/components/RelationshipAction.tsx; shared state remains in src/features/connections/state/Connections.tsx.

## Our Vibe Check

From Discover → Requests, accept a fictional request, then My mutuals → Explore a round → Invite to demo round. Four sample packs contain ten questions each. Choose Same Wavelength or Know Your Friend. Explicit simulation controls accept and lock for the fictional peer. Results reveal only after ten steps. Progress and locked answers save locally; uncommitted choices do not. No server privacy, real invites, leaderboard or notifications are implemented. Run `npm run test:rounds` after `npm run export:web` (set CHROMIUM_PATH if required).

## Tribes UI

Profile → Tribes → choose one of six sample topic rooms. Post a local message, browse room plans, create a plan or join/leave a sample plan. All conversations are fictional and no external messages are sent. Messages/plans/join states save on this device; unsubmitted drafts survive navigation only, not reload. Smooth sticker/entrance/tap animations follow the existing system/manual pause controls. Real-time rooms, authentication, verified college boundaries and moderation are future backend work.

## Updated Profile flow

Profile quick cards open My DNA and Explore Tags. View full opens Vibe Peek; compatibility opens mutual friends. DNA categories stay hidden until hold/double-tap or explicit Reveal button. Explore Tags offers six top tags, search and four-category modal picker; unsaved back navigation asks Keep editing/Discard. Tag saves reuse the profile record and refresh the landing view. No public sharing is enabled.

## DNA overview and tools

Profile → My DNA → Open DNA overview and tools. Five added screens: overview, self-description editor, grouped category view, interest-based compatibility rings and mini preview. Optional manual traits are explicitly self-described, not measured psychological scores. Custom profile tags can be added in Explore Tags and saved with the existing six-tag cap. All records remain local. Sharing/export is not connected.

### Expanded Duel
Open **Explore expanded Duel** on Profile. Eight connected pages with authored SVG character/doodle artwork, eight category choices, Custom Mix, sample/friend/random opponents, two game modes, end/per-question reveal, optional pausable practice timer, local resume/history and a clearly labelled sample leaderboard. No real multiplayer or publishing. Existing mutual friend rounds are preserved. Run `CHROMIUM_PATH=/path/to/chromium npm run test:duels` after `npm run export:web` for runtime checks.

### Settings flow
Profile settings → **Open all settings**. Includes the nine reference areas plus account/security, safety/custom hidden words, quiet hours, accessibility, wellbeing, local JSON export, device permissions, about/policy status and feedback drafts. New artwork is authored vector doodles in the supplied style. Local settings persist; authenticated security/privacy/admin actions and delivery services remain clearly marked as unconnected. Read `SETTINGS-ARCHITECTURE.md` for research and implementation boundaries. `npm run test:settings` checks the complete flow after a web export.

### New: connected entry and college onboarding

App startup now plays the three-second logo splash and opens the saved onboarding step. Student path includes creator intro/icebreakers, Google/email/phone preview entry, college email OTP preview (246810), college search/details, ID capture/upload/review, approval/rejection states, public profile with nine avatars, six Vibe questions and college Home. Creator path creates a local college group and reviews fictional student requests. All authentication/approval is explicitly sample-only. Use fictional details; ID and contact details stay in memory.

See **ONBOARDING-GUIDE.md** for every route, code ownership, persistence and backend connection requirements. Use **Explore existing UI** on the welcome page for older flows; **Open onboarding preview** on Profile returns to this journey.

### Expanded admin portal

Choose **I’m a group creator** in onboarding. The purple-and-white creator chapter reconstructs the missing first half from the supplied documents and connects identity review, group creation, logo/colors, permission preferences and the management portal. Shared branding appears in the member preview and created-group student pages. See **ADMIN-GUIDE.md** for the complete route list and backend boundaries. `npm run test:admin` verifies the expanded journey.
