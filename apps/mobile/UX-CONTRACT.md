# Profile UI behavior contract

## Expanded DNA: Stage B local accounts

CatalogueState owns account/college/mode-scoped drafts, confirmed record state
and listener/operation cleanup. dnaService owns emulator-only private record
subscriptions and bounded callables. The generated backend validator shares the
canonical model; backend/functions/src/dna.cjs owns authorization, revisions,
idempotency, category progress and separate sharing/highlight projections.
LabScreens Frame, shared Action/PrimaryAction, DNACard and Sheet remain canonical
controls/artwork/motion. Loading/error/cache-only DNA cannot open editable prompts;
Retry stays reachable without changing authentication or membership guards.

Save/Skip/highlights wait for acknowledgement. Failed saves retain drafts;
stale edits offer Reload latest instead of overwriting another session. Sharing
uses an explicit per-saved-answer confirmation Sheet; college audience requires
approved student membership of owner and reader, and VPs cannot read private or
shared answers. Connections audience is unavailable. Saving an answer removes
its earlier shared projection. Logout/account changes/unmount/revocation clear
drafts/listeners/retry state and invalidate late acknowledgements. Preview stays
session-only, development explains unavailable cloud saving, and emulator saved
state restores. No raw answers enter public profiles. See the Stage B contract
and runnable commands in docs/architecture/DNA_CATALOGUE.md.

## Expanded DNA draft: Stage A

Canonical content/types/state/screens live in features/dna. Existing Profile
routes browse 28 categories and five supplied cluster groups. LabScreens Frame
and shared Action/DNACard own controls, artwork and motion. Questions hides tabs;
category browsing retains Profile ownership. All prompts skip; only future.q01
requires seven when answered. Named pools search labels/aliases, with separate
Other text and exclusive None/Prefer not to say. Profile web labels retain
gesture/accessible Reveal and show answered coverage, never invented scores.
Zero to four highlights are explicitly chosen. Answers/drafts/highlights stay
in scoped session memory, clear on refresh/account scope change and are not
published. Stage B persistence/sharing is pending. See docs/architecture/DNA_CATALOGUE.md.

## Connected local college onboarding

In explicit Firebase emulator mode, `EntryScreens.tsx` owns college selection, synthetic ID/details and persistent membership status; `VPScreens.tsx` owns the authorized college review queue. Both reuse `EntryField`, `EntryLink`, `EntryNote`, `Action` and the existing animated student/VP frames. `onboardingService.ts` is the sole callable adapter, pinned through the demo Firebase config to local Functions in `us-central1`. Server validation and membership are authoritative. Preview approvals never satisfy Firebase routing; development mode exposes service-unavailable feedback instead of preview fallback.

Submission and review wait for the server, prevent duplicate activation, retain editable inputs on failure, and expose readable error/retry states. Callable startup has a bounded 60-second deadline. Directory/queue reads show loading, empty and failure states. Review reasons are shown to the rejected student. Private verification text and synthetic fixture choice are not persisted in device storage. College application context uses a UID-scoped key; logout clears app storage, provider state and route history. Pending/rejected status restores from the membership listener and approval alone opens student tabs. Authenticated VP navigation exposes only the connected dashboard and review destinations.

Verification: `npm run test:onboarding-app-emulator` builds a fresh emulator-mode export and exercises the actual student/VP screens with synthetic accounts on `demo-vibecheck-local`, including reload, queue connection failure/retry, rejection/resubmission, listener-driven approval and logout/account switch. Windows and phone LAN steps are in `docs/architecture/ONBOARDING_LOCAL_DEMO.md`. Native Google sign-in, phone LAN and native session persistence are pending actual device verification.

Connected Profile and six DNA Lab screens; local preview. No authentication, server permissions or destructive account actions.

| Capability | Canonical owner | Source of truth | Allowed variants | Verification |
| --- | --- | --- | --- | --- |
| Form | ProfileScreen edit draft + validateProfile | src/features/profile/data/profile.ts | profile edit, tags | tests/profile.cjs |
| Scrollbar | App.tsx web baseline / native ScrollView | DESIGN.md | platform-owned native | tests/profile.cjs |
| Toast | ProfileScreen persistent inline status | local save result | success, storage error | tests/profile.cjs |
| Overlay | components/Primitives Sheet | this contract | edit, tags, DNA, settings, menu | tests/profile.cjs |
| Button | components/Primitives Action | DESIGN.md | circle, solid, chip, card | tests/profile.cjs |

Edit: open copies current profile to draft; Cancel/Close discards; Save validates, writes local device storage, returns to profile with a status. Storage failure keeps the draft and offers retry. No external write. Tag limit is six and an empty selection is valid. Avatar is a bundled vector, never a remote URL.

Modal focus starts on close; Tab stays within; Escape restores original trigger on web. Native Modal handles back. Native keyboard avoids overlays on iOS. Persist only sample profile edits; reduced-motion preference in this preview resets on launch. System reduced motion takes precedence. Doodles remain present.

Sample counters/traits and DNA are not computed from tags. The shared student tab shell now owns Home, Discover, Tribes, Chats, and Profile. No delete, share or server-backed privacy-setting action is implemented. Connection requests remain local preview behavior, without external delivery.

## DNA Lab routes and behavior

Profile → Lab → Categories → Category → Questions → Result; Lab also opens Web. Stack Back preserves category search. Result returns directly to Lab. Route titles follow `{Route} — VibeCheck`, with no personal data. Routes are internal preview navigation, not public share links.

`src/features/dna/screens/LabScreens.tsx` owns the category form and question flow, using existing Action/PrimaryAction, ScrollView and inline status primitives. `LabState.tsx` owns versioned validated local persistence, serial writes, loading state and shared OS/manual motion preferences. Tags max six; no required answers. Explicit category Save/start commits level and tags. Back discards unsaved tag changes. Next/Skip persists each question; current uncommitted selection is discarded on leaving. Save errors retain selections and expose retry. No network, multiplayer or leaderboard states are simulated. Interest levels appear in revealed category rows; completion is separate. Empty search has clear recovery.

All Lab animations respect OS reduced motion and the same session pause setting as Profile. Background/inactive Lab loops stop. Expanded Web offers revealed category text rows and equivalent category list. Per-screen accessibility, narrow layouts and local storage failure evidence is in qa/dna-verification.json.

## Discover behavior contract

Profile → Discover → Student; Discover → Requests → Student. Search, college and category filters combine, are retained on returning to Discover, and reset together on empty-state recovery. Shared tags are exact intersections with locally edited Profile tags; otherwise the card offers new interests without claiming a match. `DiscoverScreens.tsx` uses the shared Frame and existing action primitives. No profile verification or compatibility score is simulated.

ConnectionsProvider validates a stable-ID local list, serializes request writes and updates all card/detail/list consumers after persistence succeeds. Pending can be cancelled; failed writes retain prior state and retry. No real notification, recipient transmission or automatic acceptance occurs. Busy requests are disabled, initial storage loading prevents premature sends, and missing storage has explicit feedback. Requests persist after reload; filters and motion pause are session-only.

DNACard owns all gesture behavior: collapsed spiderweb initially; long-press or double-tap reveal categories; visible Show/Hide control and keyboard activation provide equal access. Category rows on other students are informational, not editable. Lab rows navigate to category exploration. Web breathing and reveal transitions follow shared OS/manual reduced motion, stop on blur/background, and preserve vector artwork. Evidence: tests/discover.cjs and qa/discover-verification.json.

## Connections v2

The new authoritative local record is `vibecheck.connections-preview.v2`: version 2 plus disjoint outgoing, incoming and mutual stable-ID arrays. If v2 is absent, legacy v1 outgoing request IDs migrate in memory, excluding unknown/duplicate IDs and overlapping incoming samples. The first successful mutation persists v2; any present v2 is authoritative. Accepted and declined incoming requests are not re-seeded after reload. Initial fictional incoming samples are Zoya and Dev; there are no initial mutuals.

Accept atomically removes incoming/outgoing IDs and adds mutual. Decline removes incoming only. The current Requests screen can restore its latest decline; leaving/reloading clears this Undo UI, while the declined result persists. Cancelling outgoing removes only outgoing. Remove mutual uses a confirmation Sheet and preserves relationship on failure. Shared serial commit lock prevents overlapping writes; views update after durable success. Unexpected operation/unknown IDs fail rather than invent relationships.

Discover request actions, profiles, incoming cards and Sent cards use the single RelationshipAction primitive. For incoming requests, accept/decline replaces send; mutuals show a badge and a route to setup. No outgoing request is automatically accepted. Shared storage notices/loading/busy/error behavior remain local-preview only. Incoming/Sent are button filters; browser Back retains a screen instance’s selected view. Mutual friends search/college filters combine and support reset/no-results.

Friends → FriendRound accepts a mutual stable ID only; invalid or non-mutual IDs show a recovery route to incoming requests. Back to mutuals uses stack popTo, avoiding duplicate round routes. Round setup selects a category but neither creates a server session nor starts a game. It explains ten shared questions, private locked answers, a shared similarity result and dual consent for any college leaderboard. No raw answer-reveal behavior is promised. Device/synchronization encryption is not implemented in this UI milestone.

Verification: tests/connections.cjs and qa/connections-verification.json cover migration, accept/decline/Undo, persistence, friend state consistency, search/filters, removal confirmation/failure and round setup.

## Friend-round demo v1

Source: user-approved conversation of 1 October 2026: 10 shared questions, lock privately, reveal after ten, similarity versus prediction, mutual-only access. RoundScreens owns the UI/state; data/rounds.ts owns four version-1 packs and scoring. Demo controls explicitly simulate acceptance/peer locking. Local sample answers only; no actual confidentiality boundary is claimed. Session storage is keyed by pair/category and validates IDs/values/stages on restore. Writes complete before advancing; a ref lock blocks duplicate submits. Back discards only uncommitted selections and retains locked progress; reload restores committed progress. Skipped self answers exclude the question; prediction counts two directions on jointly answered questions. Zero denominator shows no score. No publishing or leaderboard action exists.

## Tribes UI milestone

Source: latest user instruction and supplied Chat & Connection reference, 1 October 2026; topic room structure supersedes the prior private-chat-first proposal. Old project AppFlow calls these committee Yap Zones; this demo follows the user's updated Tribes vocabulary and six topics. Live college membership/authorization remains unimplemented.

`state/Tribes.tsx` owns sample conversations/plans and version-1 validated local storage. All operations write before confirming; one provider lock blocks overlapping changes. Corrupt data falls back to labelled samples; save errors retain drafts and permit retry. No external delivery, actual presence, read receipt, booking or invitation is implied. Drafts live only in the mounted provider (session memory); navigating back preserves them, reloading drops unposted drafts. Submitted messages and plans, and joined state, persist after reload. Own-plan creation starts joined. Leave is reversible and does not delete the plan. No claim of real attendee count or moderation processing.

`TribeScreens` owns hub/search with clear-and-refocus, conversation/plans view controls, group composer, create form, join details. Shared Frame owns scroll/keyboard layout; shared Action owns all click semantics. Filters are button selectors, not tabs. New messages show local confirmation; no simulated automatic response. Required plan title/when/place validate on submit and focus the first missing field; note optional. Written timing is intentionally not a date picker. Chat messages capped 500 characters, plan fields capped 80/100/100/400. Data is bounded to 600 demo messages and 200 plans; limits fail with editable retry state. Chat loads earlier history explicitly. No report/block UI is fabricated: production moderation is later work.

Verification: tests/tribes.cjs and qa/tribes-verification.json. Sample gossip content concerns campus places and events, without personal rumours.

## Profile flow update

Source: latest user references and explicit approval to retain long-press/double-tap hidden-category DNA (1 October 2026). Profile → ProfileDNA → Lab/Category; Profile → ExploreTags → category picker → Category; Profile → VibePeek; Compatibility → Friends → FriendRound. Stats link Friends/Tribes/Requests. Existing edit modal is reused. These routes supersede the earlier My DNA quick-card-to-Lab and tags-to-modal shortcuts; older obsession-chip editing remains supported.

ProfileDNA and Peek reuse DNACard gesture semantics and always start collapsed when mounted. Peek does not publish or expose data to another account. useProfileSnapshot validates locally saved name/headline/bio/avatar/tags and reloads on focus. Profile itself refreshes on focus so a tag save and return shows the same selections. ExploreTags writes the existing version-1 profile record, saves before returning to Profile, caps top tags at six and retains selection on write failure. Required tag load completes before saving. Dirty back/removal uses usePreventRemove + shared Sheet, with explicit Keep editing/Discard. Pushing a category page preserves the current tag draft. Existing Lab tag/question/level saving remains independently versioned.

Four sample categories only; twelve profile tags. The category picker is a modal sheet with labelled buttons, Escape/back and focus restoration; no custom category publishing affordance. Unexplored interest levels remain unknown. No radar-chart personality percentages, follower count, sharing link or leaderboard is invented.

Verification: tests/profile-flow.cjs and qa/profileflow-verification.json plus all existing regression suites.

## DNA tools v1

Source: current user request to add missing My DNA Flow Parts 1/2 options, preserving the approved hidden spiderweb. ProfileDNA → DNAOverview → EditDNA / DNACategoryView / DNARings / DNAMini. Existing web, interest tags, Lab and Category links remain live. Editing returns to the opener after a durable save; dirty Back offers Keep editing/Discard through usePreventRemove and shared Sheet. Grouped categories show stored interests and self-descriptions, with unknown displayed as Not set. Ratings are separate from matching and friend-round data.

DNADetailsProvider owns versioned local self-description record `{version:1,ratings:{},updated}`. Only six known quality names and integer 0–4 values restore; displayed choices are 1–5 descriptive anchors. Missing ratings stay unset. Save is serial, commits before UI advance, and preserves draft on failure. Last-updated uses actual save time in Asia/Kolkata. Overview coverage counts non-skipped stored answers; it does not indicate quality or trait strength. Compatibility rings count shared profile tags case-insensitively and category IDs where declared interest level > 0, against four labelled fictional students. No numeric psychological score or online/public-sharing state is fabricated.

ExploreTags custom-tag modal validates new 2–24-character names against current selected tags; max six selected total. A case-insensitive match to a preset normalizes its spelling. Custom tags are profile-local drafts until Save interests; no global category/tag publish action exists. Public sharing and downloadable card export remain future work.

Evidence: tests/dna-extra.cjs and qa/dna-extra-verification.json, plus existing ProfileFlow/Lab regressions.

## Expanded Duel contract

Source: user-supplied Section 9 Duel Parts 1/2 and explicit expanded-flow request, 1 October 2026. DuelStart → DuelCategories → DuelOpponents → DuelLobby → DuelQuestion ↔ DuelReveal → DuelResult → DuelBoard. Profile exposes Explore expanded Duel. All controls use Action/PrimaryAction; overlays use Sheet; messages use shared inline text/live errors; scroll ownership remains Frame. No dropdown or calendar is introduced.

DuelsProvider owns validated version-1 local persistence and serial commit locking. Start replaces only the unfinished active sample session after explicit confirmation. Writes complete before navigation; failures preserve question choices or lobby settings and offer retry. Ten answers maximum; completed result history is capped at thirty and upserts by session ID, preventing duplicate completion rows. Board shows the newest ten local results. Category/opponent/lobby selections are temporary setup state; uncommitted answer choices are transient until Lock.

Same Wavelength counts exact self/peer matches; Know Your Friend reuses the existing two-direction prediction scorer. Skips are excluded and all-skipped scores are unset. Default reveal is at the end; optional open reveal is explained before starting and applies only to this fictional demo. Existing friend rounds are untouched. Every peer choice is explicitly simulated, with no sending or online status. Timer is optional, pausable, twenty seconds per question, stops on blur/background, and can be extended; expiry leaves choices editable.

Saved active sessions resume question/reveal/result. Profile identity uses the shared focus-loaded snapshot. Friend selection reflects local mutual IDs; an empty Friends filter has sample/request recovery. Random chooses from four sample students. Custom Mix alternates between two or more selected packs. Sample board filters a bounded four-person catalogue; sample point fixtures are distinguished from local points (ten per hit). Nothing is published and no consent/privacy feature is claimed. Scores are answer similarity/prediction accuracy, never personality diagnosis or friendship strength.

Verification: tests/duels.cjs covers modes, reveal privacy, custom mix, scoring/skips, restore, write failure, confirmation, timer, keyboard, narrow/reduced-motion layouts and accessibility scans. New artwork uses existing runtime tokens plus illustration pigments; no palette rebrand. Existing DNA hidden-category behavior is unchanged.

## College Home feed

Phase 2 uses existing branding state for college name/logo and the bundled campus SVG mark when no logo is set. `CollegeHomeScreen` owns feed order and renders the compact welcome doodle, pinned announcement, poll, local Tribes plans/activity, and Clubs Coming soon. `HomeAnnouncementScreen` is registered in the Home stack so Back returns to the feed with the Home tab selected. Plan and room cards open existing `TribePlan` and `TribeRoom` routes through owner-aware tab navigation.

Announcements/polls read existing local VP/Admin preview state. Missing content has explicit empty states. Poll choices validate against available options and active/closed status; submitting only changes mounted screen state. A voted card identifies only the current device's demo choice; no campus tally is fabricated or persisted. The Home header labels the feed LOCAL PREVIEW. Plans and messages remain Tribes local preview records. Frame safe areas and shared `MotionContext` retain reduced-motion and animation behavior.

Verification: `tests/home-feed.cjs` exercises active, voted, closed, single-choice, multiple-choice and invalid vote behavior; `tests/navigation.cjs` checks Home detail ownership and Tribe plan/room route connectivity.

## Settings behavior contract

Sources: user Section 8 Settings Parts 1/2 and explicit standard-settings research request, 1 October 2026; architecture and official-source rationale in SETTINGS-ARCHITECTURE.md. Hub and 20 connected routes reuse Frame/Action/PrimaryAction/Sheet. SettingsUI owns rows, Switches and audience sheets. SettingsProvider owns version-1 validated preferences, serialized writes, loading/busy/error/status. Changes show only after successful persistence; failed writes preserve the previous selection. Draft schedule and feedback forms guard in-app Back via usePreventRemove and shared Keep/Discard sheets. Every searchable input has immediate clear/recovery; local recent searches are recorded only on Enter.

Privacy audiences and notification choices are explicitly preferences for the future account/delivery system. No real visibility, last-seen feed, online presence, MFA, login-device record, admin permission or verified college status is invented. Account security and policy pages show their connection/authoring requirements and collect no credentials. Real deletion is unavailable; logout ends only the navigation preview with a clear resume path and preserved local records.

Sample blocking locally removes Discover cards, hides sample peer room messages and disables RelationshipAction. Existing connections remain saved. Hidden words are bounded custom phrases, applied to peer room messages as replacement text, with no claim of automated moderation. Muting stores a future notification preference. Admin-only Tribe controls are explanatory and never granted by a client toggle. Leave all Tribes explains that this preview tracks joined plans; its confirmed action atomically leaves those plans through TribesProvider.

Retake archives the prior valid category Entry and resets questions/cursor in one Lab storage write, preserving tags/level. Lab’s __history metadata is capped at 20 and validated on restore; regular saves preserve it. SettingsRetake renders the newest five archives. Data export reads local VibeCheck records only, with an explicit confirmation warning about profile/messages; web downloads JSON, native uses the user-controlled share sheet. No server data is requested. Reset affects SettingsProvider preferences only and explicitly restores blocked samples; profile, DNA and activity remain intact.

Quiet hours use app-validated HH:MM text fields and selected weekdays, Asia/Kolkata timezone and different start/end times. Overnight schedules are accepted; schedule delivery is absent. Appearance reuses shared session motion pause and system precedence; text-size controls are explicitly a demonstration. Feedback stores one local draft only, announces success through shared status and returns to Support; no email, chat or report is sent.

Verification: tests/settings.cjs; qa/settings-verification.json. Canonical owners and existing provider regressions are checked along with WCAG scans, storage failure, keyboard, narrow viewport, reduced motion, local export and lifecycle recovery.

## Entry/onboarding v1

Source: user references and explicit decisions on 1 October 2026. Google/college-email verification UI; six authored questions because no PRD question wording exists; first college-group creator becomes that group’s admin. These decisions supersede ten-question/platform-approved VP defaults in the uploaded documents. No real auth/approval authority is implemented.

EntryUI owns the shared labelled field adapter and inline validation; Frame owns scrolling/keyboard/footer/motion; Action and PrimaryAction own clicks; Sheet owns confirmations; OnboardingProvider owns validated, bounded version-1 progress and serialized writes. EntryScreens registers 31 routes and uses save-before-navigation. Email, phone, ID fields and image URIs stay in memory, while explicit public identity choices and sample stage/answers persist. Failed saves preserve inputs. Returning to a mounted form retains drafts; reopening ID confirmation requires recapture. Quiz saves each required answer before advancing and restores the next question; Previous permits reviewing committed choices. Only entered choices generate result tags.

Founder prompts are unscored and separate from Vibe questions. Google Sheet, alternative entry and OTP screen explicitly demonstrate authentication and never collect passwords or make external requests. Sample code is 246810; resend cooldown is sixty seconds. No real email-domain validation or account is claimed. College search is a bounded local catalogue with clear/refocus and empty recovery; search is transient and not a URL parameter. ImagePicker is the canonical platform-native upload chooser; browser gallery selection is supported; web camera shows a gallery recovery. ID capture/replacement/removal and required submission consent are explicit; images are never persisted. No OCR is fabricated.

College creator-only UI requires the local creator flag and an actual locally created group; no privilege over existing sample colleges is given. Name/domain/city validation and sample duplicate-name prevention precede creating a preview. Admin sample review confirms approval/rejection, requires a reason on rejection, saves the sample outcome and shows it consistently in its queue. The eventual backend must assign first-creator ownership atomically and enforce private request/ID access. Pending/rejected/approved local states resume; decisions are clearly simulated and do not unlock real membership.

Public profile choices reuse the canonical Profile record on completed entry; nine avatars are accepted consistently by all canonical profile readers. Own photos remain session previews with an avatar fallback. Completion returns to EntryHome, whose links open the existing owners for Tribes/Discover/Profile/Duel/Settings. Welcome’s explicit Explore existing UI saves the Profile destination for previous-flow inspection. Profile can reopen onboarding. Startup always presents EntrySplash before its saved destination; reduced motion and Skip are supported. Preview navigation/local flags provide no server protection. Terms/privacy screen is explanatory, not a final agreement.

Evidence: tests/onboarding.cjs and qa/onboarding-verification.json, plus full previous-flow regressions. Native camera denial/device behavior remains a device-testing requirement; Android/iOS exports compile only.

## Expanded admin onboarding and portal

Source: user Section 11 Part 2 plus supplied PRD/AppFlow/BackendSchema; first creator owns the new group. First-half visuals are a documented reconstruction. Creator role → AdminWelcome → existing sign-in/email preview → AdminIdentity → AdminID → AdminConfirmID → AdminCreateGroup → AdminBranding → AdminBrandPreview → AdminAccess → AdminReady → AdminDashboard. Portal links requests/review, members, announcements/compose, polls/compose, groups, tags, insights, branding, access, member preview, help. Legacy entry admin routes wrap the new canonical owners.

AdminProvider owns `vibecheck.admin-preview.v1`, validated bounded metadata, public base64 logo, role preferences and fictional queue/publications. Serial lock; persist before success; failures retain prior saved data and editable drafts. No private ID/phone/email persists. OnboardingProvider keeps private admin draft in session memory and clears it on portal entry. Group creation uses two explicit commits (admin metadata then entry catalogue/stage); failed second commit stays editable/retry, not atomic. Backend must enforce atomic uniqueness/ownership and group authorization.

GroupBrand is the public card owner for admin/member and created-college student views. Request approvals change the sample queue; approved fixtures appear in Members. Rejection requires a reason and confirmation; removal confirms and preserves review history. Publications validate and confirm before entering the shared member bulletin; poll voting is explicitly read-only. Access preferences configure hypothetical delegated roles, not owner permissions. Management portal guard requires creator/created group/completed local setup. The shared member preview is a public UI destination and permits the student path; it never exposes private identity. This guard is UX only, never a security boundary.

Canonical Frame/PrimaryAction variants, EntryField, Action, Sheet, ImagePicker and native Switch reused. Dirty in-app Back uses Keep/Discard. Bounded empty/search/error/retry states are explicit. Motion reuses reduced/system/pause behavior. Evidence: tests/admin.cjs and qa/admin-verification.json. Native ID permissions remain physical-device testing work.

## VP portal canonical ownership

VPNav owns Dashboard/Souls/Groups/Analytics/Settings navigation. VPScreens owns all expanded portal destinations; former Admin portal functions are compatibility aliases, not competing controllers. VPUI owns permission-denied/loaded/error/status presentation, wrapping choices and dirty-draft sheets. Existing AdminFrame owns safe-area footer, keyboard scrolling and the creator/group guard; optional vpPermission blocks older branding/group/tag tools for denied delegated roles. Creator keeps full access while delegated access preferences apply only to delegated seats.

VPProvider canonicalizes versioned bounded state, serializes writes, validates three unique seats starting with the creator, and denies seat/permission/shared-display changes to delegated actors. It verifies eligibility against approved/active fixtures. All patch fields with restricted capabilities are checked before mutation. CommunityDNAProvider holds optional student answers in a separate canonical record. Personal answers never enter the VP overview or public export. Scope is the one locally created community; other college worlds remain unavailable.

Critical states: maximum-three seat buttons disabled; creator removal disabled; protected VP member removal disabled; permission-denied content with dashboard recovery; rejected request needs reason; duplicate choices/date validation; no polls/announcements/categories; storage error retains draft; archive/unpublish removes student visibility; role simulation explicitly labelled; summary download failure offers retry. Publication confirms first; image selection is real local selection, video/GIF explain missing integration. Poll close confirms. Preview logout resumes without claiming auth logout. Backend authority, real delivery/analytics/IDs/E2EE remain unconnected.

No permission grants, DM export/decrypt/search or live presence are inferred. Existing student/private-demo flows remain unchanged. Activity log and request/topic state are separate provider commits; failed log may follow a successful decision. Production must atomically record the decision and audit. Evidence: admin onboarding suite plus VP suite and all previous regressions; reduced-motion, keyboard, narrow viewport and WCAG scans.

## Branding and managed-group extension

Canonical owners: CampusArtwork for school/flag/preset SVGs; BrandUI for draft hook/public mark/public surface; shared VPDirty for unsaved in-app navigation; BrandScreens for branding; GroupScreens for managed-group workflows. AdminProvider migrates old records with defaults for tagline/preset/icon/mode/style/draft/publication timestamp/group preferences/events. Brand steps persist drafts, then navigate after the dirty guard is clear. Draft save failure preserves fields. Publish validates, confirms and atomically applies the full public metadata in one provider write; it clears the draft. Reset draft confirms and leaves published metadata untouched. Public cards and member previews read the same record. Branding preview statistics derive from actual local counts. No external 'live' publication is implied.

Topic IDs are stable index-derived keys (`topic-N`) in the existing bounded catalogue. Topic assignments store existing approved campus IDs; effective rosters filter out removed campus members. Removing topic membership does not remove college membership. Removing college membership protects all VP seats and removes moderator labels. Only the creator can appoint VPs; maximum three includes creator, which cannot be demoted/removed. Moderator labels govern future public moderation, not access to DMs. Invitations do not bypass college ID verification. Role/member confirmations are app-owned Sheet dialogs. Removed approved campus fixtures can be restored; pending ID approvals remain in VPSouls/VPSoul.

Group settings persist category/description/public-post/invite preferences, public-post approval and mute choices. Server enforcement and notification delivery remain unconnected. Event timing is explicit descriptive text including IST, not a date picker or automated scheduling promise. The event list is bounded at 30, topics at 20, members at the bounded fictional fixture set. Event saves return to their owning list and preserve group scope. Reference counters/12 admins are replaced with local counts and the user's three-VP rule. Evidence: tests/branding.cjs and qa/branding-verification.json; prior suites remain required in premium-ui.json.

## Clubs placeholder
Source: user requested Clubs Coming soon entry points. Student EntryHome and VP GMGroups open one Clubs route. EntryFrame/VPFrame own layout, EntryLink owns navigation, EntryNote owns informational content, SchoolHero owns artwork. No mutations, signups, roster or club authority are implied. Back returns to the invoking page.

## Mobile browser readiness

App.tsx and shared/browser/useBrowserViewport own the web viewport and minimum
input typography; StudentNavigation owns the five safe-area tabs and detected
keyboard hiding. webLinking owns web-only URLs under the existing trusted root
gate, with only route IDs/indices accepted. Native linking/auth policy remain
unchanged. Shared Action and Sheet own minimum touch targets, wrapping, focus
and history-close behavior. shared/browser/imagePicker owns browser file
validation/cancellation; native selection delegates to the locked Expo picker.
No selection implies private upload. scripts/serve-web.cjs owns local SPA fallback.
See docs/architecture/WEB_READINESS.md and tests/web-readiness.cjs,
tests/web-linking.cjs and tests/web-auth-readiness.cjs. Physical phone keyboard,
Safari, Google OAuth, private uploads, notifications and hosting remain pending.
