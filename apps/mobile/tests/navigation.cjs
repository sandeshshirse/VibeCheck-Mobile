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
    assert.equal(STUDENT_ROUTE_OWNERS[route], tab, `${route} belongs to ${tab}`);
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
    { navigate: () => assert.fail("tab navigation should use its parent"), getParent: () => tabNavigation },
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
  navigateStudentRoute({ navigate: (...args) => calls.push(args) }, "Discover", {
    query: "travel",
  });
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
  assert.match(profile, /close\(\);\s*navigateStudentRoute\(navigation, route\)/);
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
  assert.match(source("../src/features/dna/screens/LabScreens.tsx"), /navigation\.goBack\(\)/);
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
  const discover = source("../src/features/discovery/screens/DiscoverScreens.tsx");
  assert.equal((profile.match(/navigateStudentRoute\(navigation, "DuelStart"\)/g) || []).length, 1);
  assert.match(discover, /navigateStudentRoute\(navigation, "DuelStart"\)/);
  assert.match(profile, /Same Wavelength and Know Your Friend modes/);
  assert.match(profile, /marginBottom: spacing\.md/);
  assert.match(profile, /alignItems: "stretch"/);
  assert.match(profile, /cardColumn: \{ flex: 1, minWidth: 0 \}/);
  assert.doesNotMatch(profile, /Check compatibility with a mutual friend|Explore expanded Duel/);
});

test("Home shortcuts and screen-specific student tab bars are removed", () => {
  const entry = source("../src/features/onboarding/screens/EntryScreens.tsx");
  const home = entry.split("export function EntryHomeScreen")[1].split("export function EntryCreateGroupScreen")[0];
  assert.doesNotMatch(home, /Open my profile|Explore Duel|Open settings|Explore topic Tribes|Find my people/);
  assert.match(home, /College clubs/);
  assert.doesNotMatch(source("../src/features/profile/screens/ProfileScreen.tsx"), /s\.nav/);
  assert.doesNotMatch(source("../src/features/discovery/screens/DiscoverScreens.tsx"), /function BottomNav|footer=\{<BottomNav/);
  assert.doesNotMatch(source("../src/features/duels/screens/DuelScreens.tsx"), /s\.nav/);
  assert.doesNotMatch(source("../src/shared/components/SettingsUI.tsx"), /navigation\.navigate\(route\)/);
});

test("student navigation leaves onboarding and VP route families at root", () => {
  const app = source("../App.tsx");
  assert.match(app, /\.\.\.EntryScreens/);
  assert.match(app, /\.\.\.VPScreens/);
  assert.match(app, /name="StudentTabs" component=\{StudentNavigation\}/);
  assert.match(app, /name !== "EntryHomeScreen"/);
  const onboarding = source("../src/features/onboarding/screens/EntryScreens.tsx");
  assert.match(onboarding, /routes: \[\{ name: "StudentTabs" \}\]/);
});
