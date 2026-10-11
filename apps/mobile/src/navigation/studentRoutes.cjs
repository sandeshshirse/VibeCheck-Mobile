const STUDENT_TABS = [
  { name: "HomeTab", label: "Home", icon: "home" },
  { name: "DiscoverTab", label: "Discover", icon: "search" },
  { name: "TribesTab", label: "Tribes", icon: "tribes" },
  { name: "ChatsTab", label: "Chats", icon: "chat" },
  { name: "ProfileTab", label: "Profile", icon: "profile" },
];

const PROFILE_MENU_ITEMS = [
  { label: "Settings and privacy", route: "Settings" },
  { label: "Help and support", route: "SettingsSupport" },
  { label: "About VibeCheck", route: "SettingsAbout" },
];

const STUDENT_ROUTE_OWNERS = {
  Home: "HomeTab",
  HomeAnnouncement: "HomeTab",
  Clubs: "HomeTab",
  AdminMemberPreview: "HomeTab",
  Discover: "DiscoverTab",
  Student: "DiscoverTab",
  SharedAnswers: "DiscoverTab",
  Requests: "DiscoverTab",
  Friends: "DiscoverTab",
  FriendRound: "DiscoverTab",
  RoundPlay: "DiscoverTab",
  DuelStart: "DiscoverTab",
  DuelCategories: "DiscoverTab",
  DuelOpponents: "DiscoverTab",
  DuelLobby: "DiscoverTab",
  DuelQuestion: "DiscoverTab",
  DuelReveal: "DiscoverTab",
  DuelResult: "DiscoverTab",
  DuelBoard: "DiscoverTab",
  Tribes: "TribesTab",
  TribeCreate: "TribesTab",
  TribeDetail: "TribesTab",
  TribeRoom: "TribesTab",
  CreateTribePlan: "TribesTab",
  TribePlan: "TribesTab",
  Chats: "ChatsTab",
  ChatConversation: "ChatsTab",
  Profile: "ProfileTab",
  ProfileDNA: "ProfileTab",
  ExploreTags: "ProfileTab",
  VibePeek: "ProfileTab",
  Lab: "ProfileTab",
  Categories: "ProfileTab",
  Category: "ProfileTab",
  Web: "ProfileTab",
  Questions: "ProfileTab",
  Result: "ProfileTab",
  DNAOverview: "ProfileTab",
  EditDNA: "ProfileTab",
  DNACategoryView: "ProfileTab",
  DNARings: "ProfileTab",
  DNAMini: "ProfileTab",
  Settings: "ProfileTab",
  SettingsPrivacy: "ProfileTab",
  SettingsNotifications: "ProfileTab",
  SettingsQuiet: "ProfileTab",
  SettingsLab: "ProfileTab",
  SettingsInsights: "ProfileTab",
  SettingsRetake: "ProfileTab",
  SettingsTribes: "ProfileTab",
  SettingsSafety: "ProfileTab",
  SettingsAccount: "ProfileTab",
  SettingsAppearance: "ProfileTab",
  SettingsWellbeing: "ProfileTab",
  SettingsData: "ProfileTab",
  SettingsPermissions: "ProfileTab",
  SettingsSupport: "ProfileTab",
  SettingsFeedback: "ProfileTab",
  SettingsInfo: "ProfileTab",
  SettingsAbout: "ProfileTab",
  SettingsDanger: "ProfileTab",
  SettingsLogout: "ProfileTab",
  PreviewWelcome: "ProfileTab",
};

const HIDDEN_TAB_BAR_ROUTES = new Set([
  "RoundPlay",
  "DuelQuestion",
  "DuelReveal",
  "Questions",
  "ChatConversation",
]);

function navigateStudentRoute(navigation, route, params) {
  const tab = STUDENT_ROUTE_OWNERS[route];
  if (!tab) {
    navigation.navigate(route, params);
    return;
  }
  const nestedParams = {
    screen: route,
    ...(params === undefined ? {} : { params }),
  };
  const parent = navigation.getParent?.();
  if (parent?.getState?.().type === "tab") {
    parent.navigate(tab, nestedParams);
    return;
  }
  navigation.navigate("StudentTabs", {
    screen: tab,
    params: nestedParams,
  });
}

module.exports = {
  STUDENT_TABS,
  STUDENT_ROUTE_OWNERS,
  PROFILE_MENU_ITEMS,
  HIDDEN_TAB_BAR_ROUTES,
  navigateStudentRoute,
};
