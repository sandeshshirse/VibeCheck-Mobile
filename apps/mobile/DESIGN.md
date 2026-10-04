---
version: alpha
name: VibeCheck
description: A college friendship app styled like an illustrated campus scrapbook.
colors:
  primary: '#FFD64B'
  background: '#FFF9EB'
  ink: '#25231F'
  muted: '#625C52'
  lavender: '#D9C9F2'
  purple: '#7152A3'
  mint: '#DCEACF'
  white: '#FFFFFF'
  line: '#DCD4C5'
  error: '#A12E33'
typography:
  body:
    fontFamily: 'SpaceGrotesk_400Regular'
  medium:
    fontFamily: 'SpaceGrotesk_500Medium'
  bold:
    fontFamily: 'SpaceGrotesk_700Bold'
  display:
    fontFamily: 'Oswald_600SemiBold'
rounded:
  card: '22px'
  control: '14px'
  pill: '999px'
spacing:
  page: '22px'
  section: '27px'
components:
  action: {}
  sheet: {}
  avatar: {}
---
# VibeCheck Design System

## DNA Stage B persistence controls

Extend the established owner journey with shared inline status/error controls,
ActivityIndicator and the existing accessible confirmation Sheet. Keep the
palette, typography, doodles, compact paired cards, web Reveal gestures and
motion/reduced-motion behavior. Loading/unavailable web labels replace unknown
answer counts. Saved feedback requires server acknowledgement; local preview
retains session-only wording. Explicit per-answer college sharing names its
audience and revocation limits; connections remain unavailable. No visitor,
matching or VP redesign is introduced. See UX-CONTRACT.md for canonical owners.

## DNA catalogue owner journey — Stage A, 2026-10-04

Preserve the scrapbook palette, Oswald/Space Grotesk, SVG doodles and shared
Frame/Action/DNACard motion. Profile retains its Duel card and equal-height
DNA/Explore Tags row with shared 16px spacing. Its web groups the 28 draft
categories into the five supplied clusters; labels reveal by gesture or accessible
Reveal. Show answered coverage rather than invented trait percentages. Profiles
display zero to four explicitly chosen highlights, with no automatic answer dump.
Category/name/tag search uses bounded readable lists, wrapping choices and clear
empty states. One optional prompt per page retains Back/Skip/Next and error recovery;
active prompts hide the shared tab bar. Session-only status and refresh clearing
must remain visible until Stage B provides private trusted persistence/sharing.

## Overview

Current local backend milestone: in explicit emulator mode the existing profile/avatar and six-question screens persist authenticated student setup. Profile shows the chosen public identity and a separate private introductory summary, while other social/DNA content remains labelled preview/pending. Setup has no student tabs until server-confirmed completion; loading/offline/denied errors offer Retry and Sign out. Theme, controls, doodles and motion below remain unchanged. Development cloud setup services and native verification remain pending.
A personal campus scrapbook, based on the approved VibeCheck_UI_Sample.pdf Profile reference (page 21). Gen Z college students in India; English first, phone use. Product register: personality comes through illustration, and actions stay familiar. Permanent vector doodles and a consistent illustrated avatar are the signature. No generic gradient dashboard, leaderboard-style popularity treatment or photographic dating cards. The newer PDF approval supersedes older square-corner, all-italic UIUX rules. This screen is a local UI preview, not an authenticated account.

## Colors
Runtime token source: src/shared/theme/tokens.ts; this document mirrors it (Model B). Colors map one-to-one except primary maps to colors.yellow and background to colors.paper. Avatar skin colors are illustration pigments, not semantic UI tokens. Yellow is the primary action/selection; lavender and mint support personality cards. Ink is used on all expressive surfaces. Muted text remains dark enough for the light backgrounds. Purple indicates focus and preference bars; error always includes text. Light theme only in this milestone.

## Typography
Bundled Space Grotesk body, medium and bold; Oswald semibold display. Headings use condensed uppercase; names retain natural casing. Body copy is readable sentence case. Font loading reserves a separate launch state, avoiding late swaps.

## Layout
Phone-first, maximum 460px wide; 22px horizontal padding, 27px section gaps. Scrollable content has a fixed header and persistent bottom navigation. Safe-area insets come from react-native-safe-area-context. Tablet/web center the mobile layout. Labels and long names wrap without hiding essential actions.

## Elevation & Depth
Fine ink borders, flat colored paper, no blurred shadows. Sheets sit over a translucent scrim. Avoid adding separate inset card frames to every text block.

## Shapes
22px cards, 14px controls, pills for interest tags, circular avatar and toolbar actions. Minimum touch target 44px.

## Components
Canonical owners are in UX-CONTRACT.md. Shared Action supports hover, press, selected, disabled and keyboard focus. Field errors have text, accessible live feedback and editable drafts. The shared Sheet supplies Escape, focus trapping/restoration on web and native back dismissal. Buttons keep their geometry while saving. Profile and the six DNA Lab pages are implemented navigation destinations; future tabs are clearly marked Soon and are noninteractive.

Motion: one slow 5.2-second floating doodle loop; 420ms entrance; spring tap compression. OS reduced motion and local pause remove float and entrance displacement while preserving the illustrations. Icons are hand-authored SVG strokes; all actionable icons have accessible labels. No external asset requests.

Content: light, specific and friendly. Sample stats, traits and DNA are marked as preview data; no scientific compatibility or security claims.

## Do's and Don'ts
- Keep doodles present even when motion is paused.
- Reuse shared tokens and primitives on the next screen.
- Keep form edits local until a real backend contract exists.
- Do not imply sample counters are real account activity.

## DNA Lab extension

Preserve the approved Profile scrapbook look across six connected Lab pages. Cream paper shell, hand-drawn SVG avatar/doodles, flat ink borders, yellow calls to action and lavender/mint cards remain canonical. Header and safe-area-aware footer stay fixed; the body scrolls. Use the shared Action, PrimaryAction, CircleButton and Heading primitives. Mobile width remains 460px maximum. Four sample worlds only: Friendship (lavender), Coding (mint), Movies (yellow) and Food (warm peach). Large condensed two-line headings must wrap as words, never split character runs.

The DNA card defaults to a detailed scalloped spiderweb with sixteen spokes and seven web rings. No avatars, category icons or labels appear within its collapsed web. Long-press (500ms) or double-tap (320ms window) reveals text category rows. A visible Reveal categories control supplies keyboard and accessible single-action access. This latest correction supersedes the earlier four-node avatar design. Selected tags use yellow fill plus a checkmark and pressed semantics. Question cards use the category hue, four answer rows, progress and a fixed next action. The recap shows actual answers/skips without a fabricated personality percentage.

Motion uses a restrained orchestrated hierarchy: page entrance, slow web breathing, tap springs, short question slide/fade and a small celebratory doodle on the recap. All respect system/manual reduced motion and stop Lab loops on background or blur. Friend-game messaging is a static coming-next card, never a working-looking multiplayer action.

## Discover and student profiles

Discover shares the Lab shell, type scale and navigation primitives, with a distinct DISCOVER header. Four fictional sample students use authored vector avatars, shared interest chips and detailed spiderweb cards. Search and college/category filters combine; reset recovers empty results. No numeric match score, verification badge or popularity ranking. Sample college membership is never represented as authenticated verification. Student details repeat the same avatar, tags, DNA and request action.

Request state is pending only, persisted locally and cancellable. The list/detail/card share ConnectionsProvider state. Sending never notifies a person. A yellow preview notice and post-action feedback make this visible. Future mutual tests remain informational. The Request action uses the existing Action primitive with pending/busy/error states; DNA gesture control is one app-owned Pressable surface inside shared DNACard, with explicit visible reveal fallback.

## Incoming requests and mutual friends

Requests now has Incoming and Sent filter buttons; they are selected view controls with pressed semantics, not ARIA tabs. Incoming sample cards use the same avatar/name/college pattern and the shared RelationshipAction accept/decline row. Accept shows mint feedback and a path to mutual friends. Decline provides one Undo for the latest declined request in the current request screen. No rejection reason is requested.

The Mutuals screen uses a mint count card, combined name/interest search and college filter, and individual friend cards with collapsed spiderweb DNA. No online indicator, compatibility score or verification badge is invented. Manage connection uses the existing Sheet for explicit removal confirmation. Friend Round setup is a real navigation destination and selectable four-category preview; it has no live start or fabricated results. The rules distinguish answer similarity from knowing a friend through prediction.

All new pages reuse Frame, shared typography/colors, safe-area footer and native scrolling. Connection actions use RelationshipAction on list cards, Discover and student detail so equivalent states produce equivalent controls. State persistence precedes visible relationship transitions.

## Our Vibe Check demo

FriendRound now opens RoundPlay: lobby with two modes, private-choice question, waiting, result and comparison states. Reuse Frame and all existing tokens/primitives. The signature is paired illustrated avatars separated by a DNA doodle, with ten progress segments and a yellow reveal card. Peer acceptance and locking require explicit labelled simulation buttons; no automatic fake activity. No result or answers appear before all ten steps. Local storage errors retain choices. System/manual reduced motion uses existing shared owners. This supersedes earlier setup-only statements.

## Tribes and group plans

Latest user direction (1 October 2026): interest-based group rooms are the central conversation feature; private DMs remain secondary. Six sample topics: Travel, Movies/Stand-up, Study, Campus Gossip, Coding/Tech, Sports/Gaming. Use the supplied seven-screen Chat & Connection reference for cream/yellow/lavender/ink conversation surfaces and illustration, adapted to group rooms rather than private-chat-first architecture.

Canonical route sequence: Profile Tribes action → Tribes hub → TribeRoom → CreateTribePlan → TribePlan. TribePlan returns to its room; Back preserves search and room filters. Reuse Frame, Action, PrimaryAction, Heading and StudentAvatar. TribeDoodle owns six object illustrations; TribeEntrance owns 340ms staggered entrances and one 4.8-second gentle floating sticker per page. Buttons spring through the existing Action. Loops stop on blur/background and disappear with OS/manual reduced motion, while artwork remains. No fake online counts, typing animations or automated peer replies.

Six cards are a bounded catalogue, searched locally; chat history loads 30 earlier messages at a time. Room conversations use sender labels plus ink-outlined cream/lavender bubbles. Composer resides in a safe-area footer; Frame keyboard variant uses iOS keyboard avoidance. Plans use a large object sticker, readable metadata and explicit local join state. Form uses typed timing text rather than a calendar. English/India audience; timestamps display Asia/Kolkata.

## Updated Profile flow — October 2026

Latest references: user-supplied Profile Flow Parts 1/2; approval retains hidden categories in spiderweb DNA. Profile now uses linked compact stats, two side-by-side My Vibe DNA/Explore Tags cards, full-width compatibility action and a View full path to My Vibe Peek. Counts derive from local mutuals, joined Tribe topics and incoming requests. Existing edit/illustrated avatar sheet remains canonical. No following/follower model, online status or fabricated personality percentages is introduced.

ProfileDNA and VibePeek use the shared detailed purple DNACard on a lavender surface with a yellow YOUR VIBE DNA banner. Every newly mounted card starts collapsed; no categories, emojis or trait labels inside the default web. Long-press/double-tap reveal, explicit accessible Reveal control and gentle breathing are canonical. Category rows in own DNA navigate to the existing category editor; Peek rows are read-only. Profile identity refreshes from saved local edits on focus. Tags have illustrated tiles and a four-category bottom sheet, reusing the shared Sheet's modal behavior. Six top tags; deeper category tags live separately in LabState. No trend/popularity labels without evidence.

Reused TribeEntrance supplies staggered/floating avatar entrances; Frame supplies 360ms route content entrance; Action supplies press springs; DNACard supplies breathing/reveal. Reduced motion/manual pause preserves artwork and removes motion. New ProfileFlowScreens consume useProfileSnapshot; Profile's own state refreshes on navigation focus. Save errors keep selected tags; Back with dirty tags opens a Keep editing/Discard sheet.

## DNA tools extension

User My DNA Flow Parts 1/2 (1 October 2026) adds DNA overview, editing, grouped category view, compatibility rings and compact preview. These extend existing ProfileDNA; its Open DNA overview and tools action opens the five new routes without replacing Lab/category/question behavior. Spiderweb categories remain hidden until long-press/double-tap or accessible Reveal.

Reference colours/illustration/quick-action structure are retained. Manual 1–5 trait chips replace unsupported percentage sliders: labelled self-descriptions, optional/unset, not a psychological assessment. Six qualities: Creativity, Empathy, Logic, Ambition, Humour, Adventure. DNA exploration coverage counts actual answered sample questions out of twelve. No DNA-strength or best-match percentage. Rings are three illustrated layers with real shared-tag/category counts for fictional students; their sizes are decorative, not numeric. Mini preview reuses saved identity/tags/self-descriptions and hidden spiderweb; export/public sharing is informational only.

New views reuse Frame, Action, Sheet, DNACard and TribeEntrance, preserving reduced-motion/manual pause. Category grouping uses four button filters, not ARIA tabs. Edit uses five keyboard-operable choices per trait and Leave unset, with 44px targets. Custom profile tags use an authored Sheet, max 24 characters and the existing six-tag cap; they commit only with Save interests.

## Expanded Duel — October 2026

User Duel Flow Parts 1/2 extend the existing friend round with eight connected routes: start, category, opponent, lobby, question, reveal, result and board. Palette, type and shared shell remain unchanged. The signature is a yellow illustrated two-student challenge banner with a coral comic VS burst. DuelArtwork owns reusable vector swords, heart, mask, talk bubble, question, clapperboard, rocket, people, sliders, dice, trophy, bulb and star. Artwork is recreated in the supplied reference style rather than extracted bitmap crops. Paired avatars reuse saved identity and existing students.

DuelHero and VSBurst gently float through TribeEntrance; category tiles and question options stagger in; reveal cards enter; Action supplies press springs. All respect the existing OS/manual reduced-motion owner and stop loops on blur/background. Permanent doodles stay visible when motion stops. The optional practice timer is independent of decorative motion, pauses on blur/background and never submits an answer.

Duel is a separate sample flow; existing mutual-only RoundPlay privacy stays unchanged. Eight categories include a Custom Mix with at least two packs. Scores reflect actual local answers against labelled fictional opponent choices. The board demonstrates Global/Friends/Tribes filters with explicitly fictional sample points; local practice totals are separate and never inserted into those rankings. No actual challenge, presence or global competition is implied. Reused Frame footer adds functional Discover/Tribes/Duel/Profile navigation on Duel pages.

## Connected Settings — October 2026

User Section 8 Settings Parts 1/2 establishes the visual reference: cream surfaces, yellow primary actions, lavender/mint banners, hand-drawn black outlines, gear/bell/shield/flask/clipboard/headset doodles and waving hoodie characters. SettingsArtwork owns authored vector mascots and stickers. SettingsBanner reuses TribeEntrance for one gentle floating illustration per page; lists stagger in through the same owner. Action supplies spring compression. Doodles remain visible when OS/manual reduced motion stops movement. No new palette, typography or radius system is introduced.

SettingsUI owns domain rows, labelled Switch controls, audience-selection sheets and the shared Frame wrapper. The existing Profile settings sheet retains its motion control and adds Open all settings to enter the connected flow. This preserves established quick access and focus behavior. Leaf pages share three working navigation destinations: Settings, Tribes, Profile. Clear labels take precedence over imitation of unsupported online/security states from the reference.

Research-informed additions: account/security, sample safety management and custom words, quiet hours, appearance/accessibility, wellbeing preferences, local data export/permissions and policy status. See SETTINGS-ARCHITECTURE.md for source mapping and functional/backend boundaries. Avatar identity reuses the saved Profile; support and logout have drawn hoodie mascots. Existing DNA hidden-category interaction is unchanged.

## Entry and college onboarding — October 2026

The user’s splash/Section 0/Section 1 references establish animated logo hands, hoodie founder/creator characters, cream space, black outlines, yellow actions and purple community accents. EntryArtwork owns editable vector illustrations; EntryHero reuses TribeEntrance for one gently floating illustration. EntrySplash orchestrates shapes → yellow V/peace hand → purple C/finger hand → wordmark/tagline in about three seconds, stops on blur/background, and is skippable. Reduced motion renders the complete static logo. Shared Action, Sheet and Frame preserve keyboard, press and motion behavior. Runtime palette/type tokens remain unchanged.

Nine canonical avatar choices extend the established Avatar primitive; Profile and onboarding use the same indices and persistence range. Longer forms scroll inside Frame above its fixed footer. Verification pages keep doodles secondary to legible fields and ID review. No new independent color or typography system is introduced. Indian college students, English UI, Asia/Kolkata, native phones and browser preview remain the audience/platform contract.

## Admin onboarding and campus portal — October 2026

Section 11 Part 2 establishes the admin variant: white paper, purple primary actions, lavender panels, permanent outlined doodles and shield branding. Missing Part 1 is reconstructed from supplied PRD/AppFlow documents; latest first-creator ownership rule supersedes platform approval. English campus creators, India; native phones and browser preview. Shared Frame and PrimaryAction accept a named admin tone, rather than duplicating interaction owners. Public group colors apply to the crest/card decoration; accessible app action/text colors stay fixed.

AdminUI owns the editable shield crest, floating hoodie hero and GroupBrand public card. Shared TribeEntrance supplies stagger/float; existing motion preferences and route/press animations remain canonical. Admin routes use existing EntryField, Action, Sheet and native ImagePicker. Long identity/group/branding forms scroll above fixed purple actions. Delegated permission preferences use labelled native Switches and do not grant server access. Member preview and created-college student pages read the shared branding record. Private identity is separate, transient, and cleared on portal entry. The approved hidden DNA gesture behavior is unchanged.

## VP control panel expansion — October 2026

User Section 12 Parts 1/2 define a separate Vice President portal, predominately purple/white, with Dashboard/Souls/Groups/Analytics/Settings tabs. Canonical VPNav owns the five destinations; all older portal aliases now delegate to VP screens. Existing student navigation and onboarding remain intact. VPArtwork owns campus, members, shield, DNA, megaphone, bars, report, export and lightning vector stickers. The campus hero combines an editable building doodle with the existing illustrated character. Reuse Frame admin tone, EntryField, Action/PrimaryAction, Sheet, native Switch, TribeEntrance and shared GroupBrand rather than new interaction systems. Reference palette/tile/illustration composition is retained; actual counts replace fictional 2,842/36 reference totals. Illustrative chart data is explicitly labelled.

Latest rules: creator occupies a permanent non-removable seat, total cap three; up to two active approved delegated VPs. Only creator edits seats/default delegated capabilities. Both UI/state guard those actions; role switching is labelled local simulation. Original names and handles accompany sample members. No private-message admin feature; E2EE stays an unimplemented backend requirement. Public summary excludes all identities, images, answers and messages.

DNA categories publish into a separate own-campus student web. Shared DNACard starts collapsed and retains double-tap/long-press/Reveal; custom category selections are optional local interests, separate from VP metadata and unseen in management. Categories support draft/publish/unpublish/archive/restore. Forms validate at boundaries, preserve failure drafts and guard unsaved in-app Back. Lists use bounded local search and wrapping choices, not semantic tabs. IST closing inputs reuse authored field behavior. Evidence: tests/vp.cjs, qa/vp-verification.json and axe-vp-* snapshots. Native exports are compilation evidence, not physical-device testing.

## Branding and group management — reference Sections 14/15

The signature is the reference-style school doodle: cream clock tower with gabled slate roof, two windowed wings, yellow flag, green trees/bushes, clouds and stars. CampusArtwork owns SchoolDoodle, SchoolHero, CampusFlag and seven editable logo presets. Permanent vectors remain crisp, visible with motion paused, and share TribeEntrance's gentle float/blur-background lifecycle. The school appears on branding landing, identity, college information, group detail and branded live previews. Existing Oswald/Space Grotesk and purple/white VP shell stay canonical. Bright green/slate pigments belong only to the illustration, not semantic interface tokens.

Branding is a separate ten-page save-draft/review/publish flow plus college information. BrandUI owns public BrandMark/BrandSurface, including draft overrides, computed contrast-safe foregrounds and Bold/Soft/Minimal geometry. GroupBrand/Crest delegate to those owners; old admin branding remains only for onboarding and redirects to BrandHome after setup. Light/Dark defaults apply to public community cards, not the entire student app or VP console; the preview can temporarily change mode without publishing it. Arbitrary user colours affect decorative/contrast-adjusted public surfaces; shared action colours stay fixed. The base AdminProvider owns draft and published metadata in one validated record; publishing atomically updates that local record and clears the draft.

GroupScreens owns the canonical managed-group list/detail/create/edit, member roster/add/promote/remove, settings and events. VPGroups and VPGroup are compatibility routes. Search and wrapping filters follow the shared transient local pattern. Campus membership differs explicitly from topic membership. Membership additions require existing approved campus students or restore approved removed fixtures; pending students route to canonical identity review. Creator seat is permanent, cap three VPs, VPs cannot be removed through membership controls. Promotions/removals confirm; moderators apply to campus public activity only. No DM controls or actual backend authority are introduced. Settings/preferences and local event cards are persisted; live enforcement/delivery require backend work.

## Mobile browser preparation

Preserve existing tokens, fonts, artwork and motion. Extend canonical Action/Sheet
wrapping and 44px touch targets. Web tabs reserve 60px plus safe-area inset;
native tab height remains platform-owned. Inputs retain at least 16px on web.
The existing 460px shell scales down to 320px; visual viewport changes resize
content/sheets and keep focused inputs reachable. Real phone and Safari keyboard
verification remains pending. No theme or navigation label redesign.
