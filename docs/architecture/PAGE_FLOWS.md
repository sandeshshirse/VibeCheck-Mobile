# Connected page flows
Exact exported screens: ../inventory/SCREENS.md. Literal navigation actions: ../inventory/navigation-actions.json. Dynamic route maps, reset/goBack, dialogs and provider mutations need runtime verification; the generated action list is not a complete behavioural proof.

```mermaid
flowchart TD
 Splash["Splash and creator intro"] --> Role["Choose role"]
 Role --> SignIn["Google sign-in"]
 SignIn --> Student["Student: choose college"]
 SignIn --> VP["VP: verify identity"]
 Student --> Submit["College email and private ID submission"]
 Submit --> Pending["Pending review"]
 Pending --> Decision{"VP decision"}
 Decision -->|Approve| Profile["Profile and avatar"]
 Decision -->|Reject| Retry["Reason and resubmission"]
 Retry --> Submit
 Profile --> Test["Six-question onboarding"]
 Test --> Home["Campus home"]
 VP --> Create["Create and brand group"]
 Create --> Access["Permissions and VP dashboard"]
 Access --> Decision
```

In Firebase modes, the root route is derived from `onAuthStateChanged` and a
server-issued membership. The college picker requires an active Firebase
session; an absent session routes to sign-in. A missing membership keeps the
user at college selection and does not create an application. The isolated
Preview mode demonstrates local application and approve/reject screens only;
the ID image and private fields remain in memory, and its local decisions never
issue cloud membership.

```mermaid
flowchart TD
 App["Expo app"] --> Entry["Onboarding and pending states: root stack"]
 App --> VP["VP control panel: root stack"]
 App --> Tabs["Student tabs: Home · Discover · Tribes · Chats · Profile"]
 Tabs --> Home["Home: college feed"]
 Home --> HomeBrand["College logo/name + compact campus doodle"]
 HomeBrand --> Announce["Pinned announcement"]
 Announce --> AnnounceDetail["HomeAnnouncement: Home-owned detail"]
 Announce --> Poll["Active / voted / closed demo poll"]
 Poll --> Vote["Screen-local vote and honest results state"]
 Vote --> Plans["Upcoming plans from Tribes state"]
 Plans --> Activity["Recent Tribe activity"]
 Activity --> Clubs["Clubs Coming soon"]
 Plans -. open a plan .-> PlanDetail["Existing TribePlan detail in Tribes"]
 Activity -. open a room .-> Room["Existing TribeRoom detail in Tribes"]
 Tabs --> Discover["Discover people, requests and connections"]
 Discover --> Duel["Canonical Vibe Duel setup"]
 Duel --> Questions["Active Duel: tab bar hidden"]
 Tabs --> Tribes["Topic rooms, details and plans"]
 Tribes --> Rooms["College conversation previews"]
 Tabs --> Chats["Personal chats unavailable in this preview"]
 Chats --> Thread["Reserved individual route: tab bar hidden"]
 Tabs --> Profile["Profile, DNA, interests and Personality Lab"]
 Profile --> Settings["Settings and privacy"]
 Profile --> Support["Help and support"]
 Profile --> About["About VibeCheck"]
 Profile --> Quiz["Active Personality Lab quiz: tab bar hidden"]
```

Student tab order, route ownership, contextual shortcuts, and Back behavior
are documented in [STUDENT_NAVIGATION.md](../navigation/STUDENT_NAVIGATION.md).

```mermaid
flowchart TD
 VP["VP dashboard"] --> Review["Pending souls and ID review"]
 VP --> Groups["Groups and members"]
 Groups --> Roles["Promote, remove and scoped settings"]
 VP --> Broadcast["Announcements and poll creation"]
 VP --> Analytics["College growth and activity"]
 VP --> DNA["College DNA categories"]
 VP --> Branding["Logo, identity and theme"]
 Branding --> Preview["Live branding preview"]
 Preview --> Publish["Summary and publish"]
 VP --> Settings["VP preferences and access"]
 Settings --> Seats["Creator-protected three VP seats"]
 Groups --> Clubs["Clubs Coming soon: later"]
```

Canonical interaction contract: Back restores owning page/draft; Cancel discards only after existing confirmation; successful save returns to owning view; validation preserves entered values. Existing app-specific exceptions are in apps/mobile/UX-CONTRACT.md. All remote workflows need loading/empty/error/offline/permission-denied states.
