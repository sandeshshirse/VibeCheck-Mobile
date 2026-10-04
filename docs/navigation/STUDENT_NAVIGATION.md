# Student navigation

## Connected student setup gate

In emulator mode, approved student membership loads a server-confirmed private setup record before entering tabs. Missing profile opens existing Profile → Avatar → Preview screens; saved profile proceeds to the six-question Vibe intro/test and summary confirmation. Answers resume after refresh. Server completion opens Home. Loading, offline, denied and invalid records fail closed with Retry/Sign out; membership revocation takes precedence. Setup screens keep tabs hidden. Logout/UID changes clear navigation and feature providers. Development mode reports the undeployed service; preview completion is never substituted. See [profile/intro contract](../architecture/STUDENT_PROFILE_INTRO.md).

The Expo app (`apps/mobile`) now has one shared student tab shell. The ordered
tabs are Home, Discover, Tribes, Chats, and Profile. Their SVG icons and
accessibility labels are declared in `apps/mobile/src/navigation/studentRoutes.cjs`.

## Route ownership

Stage A DNA routes retain their names and Profile ownership, now using the
28-category draft. `Questions` still hides tabs. Profile shows the web and zero
to four explicitly chosen highlights. Preview answers remain session-only;
Stage B emulator answers/highlights restore from private server-confirmed records,
with loading/error/Retry controls and per-answer sharing in the existing question
screen. Development never substitutes preview data for unavailable cloud saving.
The six-question setup gate is unchanged. See [catalogue contract](../architecture/DNA_CATALOGUE.md).

| Tab | Owned routes |
|---|---|
| Home | College feed, `HomeAnnouncement`, `Clubs` (Coming soon), `AdminMemberPreview` (local bulletin preview) |
| Discover | People search and detail, requests, friends, friend-round setup, and the canonical Vibe Duel setup/question/reveal/result flow |
| Tribes | Topic list, room, plan creation, and plan detail |
| Chats | Personal chat availability notice and the reserved individual-conversation route |
| Profile | Profile editing, DNA, interests, Personality Lab, Settings, support, and About |

Home owns the college feed and pinned-announcement details. Its ordered feed
shows current college branding, compact school artwork, announcements, polls,
Tribes plans/activity, and Clubs Coming soon. Announcement and poll content
comes from local VP/Admin preview state; without it, helpful empty states are
shown. Poll selection/results are screen-local demo state, with no campus
totals or server persistence. Plans and activity come from local Tribes state.
Plan and room shortcuts use existing Tribes routes; the new announcement detail
remains in Home.

Chats is a truthful placeholder. There is no personal conversation list,
individual message history, live delivery, or end-to-end encryption in this
build. Tribes remains a local preview as documented by its feature owner.

## Navigation behavior

- Onboarding and the VP control panel remain in the root stack. Completing the
  local onboarding preview opens the student tab shell; this is not
  authentication or college membership.
- Each tab owns a native stack. Switching tabs retains that tab's route stack
  and screen state. Android Back pops the current stack, then follows tab visit
  history.
- Ordinary details keep the tab bar visible and mark their owning tab active.
  The bar hides on `Questions`, `RoundPlay`, `DuelQuestion`, `DuelReveal`, and
  `ChatConversation`. Onboarding and VP screens are outside the student shell.
- `navigateStudentRoute` routes contextual shortcuts to the owning tab and
  carries their parameters. A shortcut from the VP side enters the student
  shell explicitly, keeping the VP stack separate.
- The top-right Profile menu offers Settings and privacy, Help and support,
  and About VibeCheck. Selecting an item closes the animated, accessible sheet
  before opening its canonical destination. The native modal handles Android
  Back by closing the sheet first. Motion follows the shared reduced-motion
  setting.
- Home hides the onboarding Back control at its root, while announcement
  details retain Home ownership and the tab bar. Its college logo uses existing
  branding state and falls back to the campus SVG mark when no logo is set.
- Profile presents one Vibe Duel entry to the canonical `DuelStart` flow. That
  flow retains Same Wavelength and Know Your Friend modes, then offers mutual
  friends as opponents when available. The DNA/Explore Tags row uses shared
  16px spacing below it; paired cards stretch to equal height and allow labels
  and descriptions to wrap.
- Clubs stays reachable from Home as Coming soon. The feed keeps the campus
  SVG artwork and has no generic shortcuts to Profile, Settings, Discover,
  Tribes, or Duel.
- Onboarding preview entry is available only in development, from Settings
  About. Normal student screens do not expose onboarding controls.
- The app has no configured `NavigationContainer` deep-link mapping. Existing
  screen names are retained where possible; the completed onboarding route now
  enters the `StudentTabs` shell.

## Owners and checks

- `apps/mobile/src/navigation/StudentNavigation.tsx` defines the nested tab and
  stack navigators, tab appearance, reduced-motion transitions, and hidden-bar
  policy.
- `apps/mobile/src/navigation/studentRoutes.cjs` defines route ownership,
  contextual navigation, the Profile menu destinations, and routes that hide
  the tab bar. `studentRoutes.d.cts` provides TypeScript declarations.
- `apps/mobile/tests/navigation.cjs` checks tab order and icons, route
  registration/ownership, contextual parameters, menu destinations, Back
  behavior, hidden-bar routes, duplicate-entry cleanup, and separation of
  onboarding/VP routes.

## Web browser URLs

The web-only linking adapter maps the existing stacks to /student/home,
/student/discover, /student/tribes, /student/chats and /student/profile. Details
retain ownership and a root for Back on direct entry. Browser history and
refresh are supported with a SPA fallback server. URLs cannot select account,
approval or private drafts; the trusted root gate restricts available routes.
Native linking is unchanged. See ../architecture/WEB_READINESS.md for Windows
preview commands and pending real phone/release work.
