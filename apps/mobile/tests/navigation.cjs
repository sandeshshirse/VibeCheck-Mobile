const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const source = (file) => fs.readFileSync(path.join(__dirname, file), "utf8");
const {
  STUDENT_TABS,
  STUDENT_ROUTE_OWNERS,
  PROFILE_MENU_ITEMS,
  HIDDEN_TAB_BAR_ROUTES,
  navigateStudentRoute,
} = require("../src/navigation/studentRoutes.cjs");

test("student tabs keep the agreed order, labels and icons", () => {
  assert.equal(
    JSON.stringify(STUDENT_TABS),
    JSON.stringify([
      { name: "HomeTab", label: "Home", icon: "home" },
      { name: "DiscoverTab", label: "Discover", icon: "search" },
      { name: "TribesTab", label: "Tribes", icon: "tribes" },
      { name: "ChatsTab", label: "Chats", icon: "chat" },
      { name: "ProfileTab", label: "Profile", icon: "profile" },
    ]),
  );
});

test("routes stay in their owning tab, including all detail routes", () => {
  const expected = {
    Home: "HomeTab",
    HomeAnnouncement: "HomeTab",
    Clubs: "HomeTab",
    Discover: "DiscoverTab",
    Student: "DiscoverTab",
    Requests: "DiscoverTab",
    Friends: "DiscoverTab",
    FriendRound: "DiscoverTab",
    RoundPlay: "DiscoverTab",
    DuelStart: "DiscoverTab",
    DuelQuestion: "DiscoverTab",
    Tribes: "TribesTab",
    TribeRoom: "TribesTab",
    TribeCreate: "TribesTab",
    TribeDetail: "TribesTab",
    CreateTribePlan: "TribesTab",
    Chats: "ChatsTab",
    ChatConversation: "ChatsTab",
    Profile: "ProfileTab",
    Lab: "ProfileTab",
    Questions: "ProfileTab",
    Settings: "ProfileTab",
    SettingsSupport: "ProfileTab",
    SettingsAbout: "ProfileTab",
  };
  for (const [route, tab] of Object.entries(expected)) {
    assert.equal(
      STUDENT_ROUTE_OWNERS[route],
      tab,
      `${route} belongs to ${tab}`,
    );
  }
  const nav = source("../src/navigation/StudentNavigation.tsx");
  for (const route of Object.keys(STUDENT_ROUTE_OWNERS)) {
    assert.match(nav, new RegExp(`name="${route}"`), `${route} is registered`);
  }
});

test("context navigation opens a detail in the owning tab and preserves params", () => {
  const calls = [];
  const tabNavigation = {
    getState: () => ({ type: "tab" }),
    navigate: (...args) => calls.push(args),
  };
  navigateStudentRoute(
    {
      navigate: () => assert.fail("tab navigation should use its parent"),
      getParent: () => tabNavigation,
    },
    "TribeRoom",
    { id: "study" },
  );
  assert.equal(calls.length, 1);
  assert.equal(calls[0][0], "TribesTab");
  assert.equal(calls[0][1].screen, "TribeRoom");
  assert.equal(calls[0][1].params.id, "study");
});

test("VP and onboarding shortcuts enter the student tab shell explicitly", () => {
  const calls = [];
  navigateStudentRoute(
    { navigate: (...args) => calls.push(args) },
    "Discover",
    {
      query: "travel",
    },
  );
  assert.equal(calls[0][0], "StudentTabs");
  assert.equal(calls[0][1].screen, "DiscoverTab");
  assert.equal(calls[0][1].params.screen, "Discover");
  assert.equal(calls[0][1].params.params.query, "travel");
});

test("profile menu opens only the canonical Settings, Support and About routes", () => {
  assert.equal(
    JSON.stringify(PROFILE_MENU_ITEMS),
    JSON.stringify([
      { label: "Settings and privacy", route: "Settings" },
      { label: "Help and support", route: "SettingsSupport" },
      { label: "About VibeCheck", route: "SettingsAbout" },
    ]),
  );
  const profile = source("../src/features/profile/screens/ProfileScreen.tsx");
  assert.match(profile, /PROFILE_MENU_ITEMS\.map/);
  assert.match(profile, /label="Open profile menu"/);
  assert.match(
    profile,
    /close\(\);\s*navigateStudentRoute\(navigation, route\)/,
  );
  assert.doesNotMatch(profile, /Open onboarding preview/);
  const about = source("../src/features/settings/screens/SettingsScreens.tsx");
  assert.match(about, /\{__DEV__ &&/);
  assert.match(about, /Development: onboarding preview/);
});

test("Android Back closes the modal menu and tab Back uses visit history", () => {
  const primitives = source("../src/shared/components/Primitives.tsx");
  const tabs = source("../src/navigation/StudentNavigation.tsx");
  assert.match(primitives, /onRequestClose=\{onClose\}/);
  assert.match(tabs, /backBehavior="history"/);
  assert.equal((tabs.match(/<Stack\.Navigator/g) || []).length, 5);
  assert.doesNotMatch(tabs, /unmountOnBlur|popToTopOnBlur/);
  assert.match(
    source("../src/features/dna/screens/LabScreens.tsx"),
    /navigation\.goBack\(\)/,
  );
});

test("only active quiz, Duel and individual conversation routes hide the tab bar", () => {
  for (const route of [
    "Questions",
    "RoundPlay",
    "DuelQuestion",
    "DuelReveal",
    "ChatConversation",
  ])
    assert.equal(HIDDEN_TAB_BAR_ROUTES.has(route), true, `${route} hides tabs`);
  assert.equal(HIDDEN_TAB_BAR_ROUTES.has("TribeRoom"), false);
  assert.equal(HIDDEN_TAB_BAR_ROUTES.has("Student"), false);
  const tabs = source("../src/navigation/StudentNavigation.tsx");
  assert.match(tabs, /HIDDEN_TAB_BAR_ROUTES\.has\(focusedRoute\)/);
});

test("Profile and Discover use one canonical Duel flow; Profile has one Duel entry", () => {
  const profile = source("../src/features/profile/screens/ProfileScreen.tsx");
  const discover = source(
    "../src/features/discovery/screens/DiscoverScreens.tsx",
  );
  assert.equal(
    (profile.match(/navigateStudentRoute\(navigation, "DuelStart"\)/g) || [])
      .length,
    1,
  );
  assert.match(discover, /navigateStudentRoute\(navigation, "DuelStart"\)/);
  assert.match(profile, /Same Wavelength and Know Your Friend modes/);
  assert.match(profile, /marginBottom: spacing\.md/);
  assert.match(profile, /alignItems: "stretch"/);
  assert.match(profile, /cardColumn: \{ flex: 1, minWidth: 0 \}/);
  assert.doesNotMatch(
    profile,
    /Check compatibility with a mutual friend|Explore expanded Duel/,
  );
});

test("Home feed keeps details in Home and uses existing Tribe detail routes", () => {
  const home = source(
    "../src/features/college-home/screens/CollegeHomeScreen.tsx",
  );
  const tabs = source("../src/navigation/StudentNavigation.tsx");
  assert.match(home, /navigation\.navigate\("HomeAnnouncement"/);
  assert.match(home, /navigateStudentRoute\(navigation, "TribeRoom"/);
  assert.match(home, /navigateStudentRoute\(navigation, "TribePlan"/);
  assert.match(home, /navigation\.navigate\("Clubs"\)/);
  assert.match(home, /hideBack/);
  for (const route of ["HomeAnnouncement", "TribeRoom", "TribePlan", "Clubs"])
    assert.match(tabs, new RegExp(`name="${route}"`), `${route} is reachable`);
  assert.doesNotMatch(
    home,
    /navigateStudentRoute\(navigation, "Profile"|navigateStudentRoute\(navigation, "DuelStart"|Settings/,
  );
});

test("Home announcement details keep Home ownership; plans and rooms keep Tribes ownership", () => {
  const calls = [];
  const tabNavigation = {
    getState: () => ({ type: "tab" }),
    navigate: (...args) => calls.push(args),
  };
  for (const [route, tab] of [
    ["HomeAnnouncement", "HomeTab"],
    ["TribePlan", "TribesTab"],
    ["TribeRoom", "TribesTab"],
  ]) {
    const params = { id: "detail-1" };
    navigateStudentRoute(
      {
        navigate: () => assert.fail("context route must use its owning tab"),
        getParent: () => tabNavigation,
      },
      route,
      params,
    );
    assert.equal(calls.at(-1)[0], tab);
    assert.equal(calls.at(-1)[1].screen, route);
    assert.equal(calls.at(-1)[1].params.id, params.id);
  }
});

test("Home tabs and old onboarding-style Home content are replaced", () => {
  const entry = source("../src/features/onboarding/screens/EntryScreens.tsx");
  const home = source(
    "../src/features/college-home/screens/CollegeHomeScreen.tsx",
  );
  assert.doesNotMatch(entry, /export function EntryHomeScreen/);
  assert.match(home, /Pinned announcement/);
  assert.match(home, /Active poll/);
  assert.match(home, /Upcoming campus plans/);
  assert.match(home, /Recent Tribe activity/);
  assert.match(home, /College Clubs/);
  assert.doesNotMatch(
    source("../src/features/profile/screens/ProfileScreen.tsx"),
    /s\.nav/,
  );
  assert.doesNotMatch(
    source("../src/features/discovery/screens/DiscoverScreens.tsx"),
    /function BottomNav|footer=\{<BottomNav/,
  );
  assert.doesNotMatch(
    source("../src/features/duels/screens/DuelScreens.tsx"),
    /s\.nav/,
  );
  assert.doesNotMatch(
    source("../src/shared/components/SettingsUI.tsx"),
    /navigation\.navigate\(route\)/,
  );
});

test("student navigation leaves onboarding and VP route families at root", () => {
  const app = source("../App.tsx");
  assert.match(app, /\.\.\.EntryScreens/);
  assert.match(app, /\.\.\.VPScreens/);
  assert.match(app, /name="StudentTabs" component=\{StudentNavigation\}/);
  assert.match(app, /name !== "EntryHomeScreen"/);
  const onboarding = source(
    "../src/features/onboarding/screens/EntryScreens.tsx",
  );
  assert.match(onboarding, /routes: \[\{ name: "StudentTabs" \}\]/);
});

test("web student screens expose one focused main and a named tab navigation landmark", () => {
  const frame = source("../src/features/dna/screens/LabScreens.tsx");
  const tabs = source("../src/navigation/StudentNavigation.tsx");
  assert.match(frame, /const isFocused = useIsFocused\(\)/);
  assert.match(
    frame,
    /role=\{Platform\.OS === "web" && isFocused \? "main" : undefined\}/,
  );
  assert.match(tabs, /BottomTabBar \{\.\.\.props\}/);
  assert.match(tabs, /role="navigation"/);
  assert.match(tabs, /aria-label="Student navigation"/);
  assert.equal((tabs.match(/role="navigation"/g) || []).length, 1);
});
