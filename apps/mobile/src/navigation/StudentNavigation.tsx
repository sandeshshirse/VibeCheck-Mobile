import React from "react";
import { Platform, View } from "react-native";
import {
  BottomTabBar,
  createBottomTabNavigator,
} from "@react-navigation/bottom-tabs";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { getFocusedRouteNameFromRoute } from "@react-navigation/native";
import { Icon } from "../shared/components/Artwork";
import { colors as c, fonts as f } from "../shared/theme/tokens";
import { useLab } from "../features/dna/state/LabState";
import {
  CollegeHomeScreen,
  HomeAnnouncementScreen,
} from "../features/college-home/screens/CollegeHomeScreen";
import * as AdminScreens from "../features/admin-onboarding/screens/AdminScreens";
import * as ClubsScreens from "../features/clubs/screens/ClubsScreen";
import {
  DiscoverScreen,
  SharedAnswersScreen,
  StudentScreen,
} from "../features/discovery/screens/DiscoverScreens";
import {
  RequestsScreen,
  FriendsScreen,
  FriendRoundScreen,
} from "../features/connections/screens/ConnectionsScreens";
import { RoundPlayScreen } from "../features/friend-rounds/screens/RoundScreens";
import {
  DuelStartScreen,
  DuelCategoriesScreen,
  DuelOpponentsScreen,
  DuelLobbyScreen,
  DuelQuestionScreen,
  DuelRevealScreen,
  DuelResultScreen,
  DuelBoardScreen,
} from "../features/duels/screens/DuelScreens";
import {
  TribesScreen,
  TribeRoomScreen,
  CreateTribePlanScreen,
  TribePlanScreen,
} from "../features/tribes/screens/TribeScreens";
import { ConnectedTribeCreateScreen, ConnectedTribeDetailScreen } from "../features/tribes/screens/ConnectedTribesScreens";
import {
  ChatsScreen,
  ChatConversationScreen,
} from "../features/direct-messages/screens/ChatsScreens";
import { ProfileScreen } from "../features/profile/screens/ProfileScreen";
import {
  ProfileDNAScreen,
  VibePeekScreen,
} from "../features/profile/screens/ProfileFlowScreens";
import {
  EditDNAScreen,
  DNARingsScreen,
} from "../features/dna/screens/DNAExtraScreens";
import {
  CatalogueHomeScreen as LabScreen,
  CatalogueHomeScreen as CategoriesScreen,
  CatalogueHomeScreen as WebScreen,
  CatalogueHomeScreen as DNAOverviewScreen,
  CatalogueHomeScreen as DNACategoryViewScreen,
  CatalogueCategoryScreen as CategoryScreen,
  CatalogueQuestionScreen as QuestionsScreen,
  CatalogueResultScreen as ResultScreen,
  CatalogueHighlightsScreen as ExploreTagsScreen,
} from "../features/dna/screens/CatalogueScreens";
const DNAMiniScreen = ProfileDNAScreen;
import {
  SettingsHomeScreen,
  SettingsPrivacyScreen,
  SettingsNotificationsScreen,
  SettingsQuietScreen,
  SettingsLabScreen,
  SettingsInsightsScreen,
  SettingsRetakeScreen,
  SettingsTribesScreen,
  SettingsSafetyScreen,
  SettingsAccountScreen,
  SettingsAppearanceScreen,
  SettingsWellbeingScreen,
  SettingsDataScreen,
  SettingsPermissionsScreen,
  SettingsSupportScreen,
  SettingsFeedbackScreen,
  SettingsInfoScreen,
  SettingsAboutScreen,
  SettingsDangerScreen,
  SettingsLogoutScreen,
  PreviewWelcomeScreen,
} from "../features/settings/screens/SettingsScreens";
import { STUDENT_TABS, HIDDEN_TAB_BAR_ROUTES } from "./studentRoutes.cjs";

import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useBrowserKeyboard } from "../shared/browser/useBrowserViewport";

const Tabs = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

function HomeStack() {
  const { reduced } = useLab();
  return (
    <Stack.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerShown: false,
        animation: reduced ? "none" : "slide_from_right",
      }}
    >
      <Stack.Screen name="Home" component={CollegeHomeScreen} />
      <Stack.Screen
        name="HomeAnnouncement"
        component={HomeAnnouncementScreen}
      />
      <Stack.Screen name="Clubs" component={ClubsScreens.ClubsScreen} />
      <Stack.Screen
        name="AdminMemberPreview"
        component={AdminScreens.AdminMemberPreviewScreen}
      />
    </Stack.Navigator>
  );
}

function DiscoverStack() {
  const { reduced } = useLab();
  return (
    <Stack.Navigator
      initialRouteName="Discover"
      screenOptions={{
        headerShown: false,
        animation: reduced ? "none" : "slide_from_right",
      }}
    >
      <Stack.Screen name="Discover" component={DiscoverScreen} />
      <Stack.Screen name="Student" component={StudentScreen} />
      <Stack.Screen name="SharedAnswers" component={SharedAnswersScreen} />
      <Stack.Screen name="Requests" component={RequestsScreen} />
      <Stack.Screen name="Friends" component={FriendsScreen} />
      <Stack.Screen name="FriendRound" component={FriendRoundScreen} />
      <Stack.Screen name="RoundPlay" component={RoundPlayScreen} />
      <Stack.Screen name="DuelStart" component={DuelStartScreen} />
      <Stack.Screen name="DuelCategories" component={DuelCategoriesScreen} />
      <Stack.Screen name="DuelOpponents" component={DuelOpponentsScreen} />
      <Stack.Screen name="DuelLobby" component={DuelLobbyScreen} />
      <Stack.Screen name="DuelQuestion" component={DuelQuestionScreen} />
      <Stack.Screen name="DuelReveal" component={DuelRevealScreen} />
      <Stack.Screen name="DuelResult" component={DuelResultScreen} />
      <Stack.Screen name="DuelBoard" component={DuelBoardScreen} />
    </Stack.Navigator>
  );
}

function TribesStack() {
  const { reduced } = useLab();
  return (
    <Stack.Navigator
      initialRouteName="Tribes"
      screenOptions={{
        headerShown: false,
        animation: reduced ? "none" : "slide_from_right",
      }}
    >
      <Stack.Screen name="Tribes" component={TribesScreen} />
      <Stack.Screen name="TribeCreate" component={ConnectedTribeCreateScreen} />
      <Stack.Screen name="TribeDetail" component={ConnectedTribeDetailScreen} />
      <Stack.Screen name="TribeRoom" component={TribeRoomScreen} />
      <Stack.Screen name="CreateTribePlan" component={CreateTribePlanScreen} />
      <Stack.Screen name="TribePlan" component={TribePlanScreen} />
    </Stack.Navigator>
  );
}

function ChatsStack() {
  const { reduced } = useLab();
  return (
    <Stack.Navigator
      initialRouteName="Chats"
      screenOptions={{
        headerShown: false,
        animation: reduced ? "none" : "slide_from_right",
      }}
    >
      <Stack.Screen name="Chats" component={ChatsScreen} />
      <Stack.Screen
        name="ChatConversation"
        component={ChatConversationScreen}
      />
    </Stack.Navigator>
  );
}

function ProfileStack() {
  const { reduced } = useLab();
  return (
    <Stack.Navigator
      initialRouteName="Profile"
      screenOptions={{
        headerShown: false,
        animation: reduced ? "none" : "slide_from_right",
      }}
    >
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="ProfileDNA" component={ProfileDNAScreen} />
      <Stack.Screen name="ExploreTags" component={ExploreTagsScreen} />
      <Stack.Screen name="VibePeek" component={VibePeekScreen} />
      <Stack.Screen name="DNAOverview" component={DNAOverviewScreen} />
      <Stack.Screen name="EditDNA" component={EditDNAScreen} />
      <Stack.Screen name="DNACategoryView" component={DNACategoryViewScreen} />
      <Stack.Screen name="DNARings" component={DNARingsScreen} />
      <Stack.Screen name="DNAMini" component={DNAMiniScreen} />
      <Stack.Screen name="Lab" component={LabScreen} />
      <Stack.Screen name="Categories" component={CategoriesScreen} />
      <Stack.Screen name="Category" component={CategoryScreen} />
      <Stack.Screen name="Web" component={WebScreen} />
      <Stack.Screen name="Questions" component={QuestionsScreen} />
      <Stack.Screen name="Result" component={ResultScreen} />
      <Stack.Screen name="Settings" component={SettingsHomeScreen} />
      <Stack.Screen name="SettingsPrivacy" component={SettingsPrivacyScreen} />
      <Stack.Screen
        name="SettingsNotifications"
        component={SettingsNotificationsScreen}
      />
      <Stack.Screen name="SettingsQuiet" component={SettingsQuietScreen} />
      <Stack.Screen name="SettingsLab" component={SettingsLabScreen} />
      <Stack.Screen
        name="SettingsInsights"
        component={SettingsInsightsScreen}
      />
      <Stack.Screen name="SettingsRetake" component={SettingsRetakeScreen} />
      <Stack.Screen name="SettingsTribes" component={SettingsTribesScreen} />
      <Stack.Screen name="SettingsSafety" component={SettingsSafetyScreen} />
      <Stack.Screen name="SettingsAccount" component={SettingsAccountScreen} />
      <Stack.Screen
        name="SettingsAppearance"
        component={SettingsAppearanceScreen}
      />
      <Stack.Screen
        name="SettingsWellbeing"
        component={SettingsWellbeingScreen}
      />
      <Stack.Screen name="SettingsData" component={SettingsDataScreen} />
      <Stack.Screen
        name="SettingsPermissions"
        component={SettingsPermissionsScreen}
      />
      <Stack.Screen name="SettingsSupport" component={SettingsSupportScreen} />
      <Stack.Screen
        name="SettingsFeedback"
        component={SettingsFeedbackScreen}
      />
      <Stack.Screen name="SettingsInfo" component={SettingsInfoScreen} />
      <Stack.Screen name="SettingsAbout" component={SettingsAboutScreen} />
      <Stack.Screen name="SettingsDanger" component={SettingsDangerScreen} />
      <Stack.Screen name="SettingsLogout" component={SettingsLogoutScreen} />
      <Stack.Screen name="PreviewWelcome" component={PreviewWelcomeScreen} />
    </Stack.Navigator>
  );
}

const tabScreens = {
  HomeTab: HomeStack,
  DiscoverTab: DiscoverStack,
  TribesTab: TribesStack,
  ChatsTab: ChatsStack,
  ProfileTab: ProfileStack,
} as const;

export function StudentNavigation() {
  const inset = useSafeAreaInsets();
  const browserKeyboard = useBrowserKeyboard();
  const { reduced } = useLab();
  return (
    <Tabs.Navigator
      initialRouteName="HomeTab"
      backBehavior="history"
      tabBar={(props) => (
        <View
          role="navigation"
          aria-label="Student navigation"
          style={{ width: "100%" }}
        >
          <BottomTabBar {...props} />
        </View>
      )}
      screenOptions={({ route }) => {
        const rootRoute =
          {
            HomeTab: "Home",
            DiscoverTab: "Discover",
            TribesTab: "Tribes",
            ChatsTab: "Chats",
            ProfileTab: "Profile",
          }[route.name] || "";
        const focusedRoute = getFocusedRouteNameFromRoute(route) || rootRoute;
        return {
          headerShown: false,
          tabBarHideOnKeyboard: true,
          tabBarStyle: [
            styles.tabBar,
            {
              paddingBottom: Math.max(4, inset.bottom),
              ...(Platform.OS === "web" ? { height: 60 + inset.bottom } : {}),
            },
            (browserKeyboard || HIDDEN_TAB_BAR_ROUTES.has(focusedRoute)) &&
              styles.hidden,
          ],
          tabBarActiveTintColor: c.ink,
          tabBarInactiveTintColor: c.muted,
          tabBarLabelStyle: styles.tabLabel,
          tabBarItemStyle: { minHeight: 44 },
          tabBarIcon: ({ color, size, focused }) => {
            const item = STUDENT_TABS.find((x) => x.name === route.name);
            return item ? (
              <Icon
                name={item.icon}
                size={focused ? size + 1 : size}
                color={color}
                stroke={focused ? 2.2 : 1.7}
              />
            ) : null;
          },
          animation: reduced ? "none" : "shift",
        };
      }}
    >
      {STUDENT_TABS.map(({ name, label }) => (
        <Tabs.Screen
          key={name}
          name={name}
          component={tabScreens[name]}
          options={{
            title: label,
            tabBarLabel: label,
            tabBarAccessibilityLabel: `${label} tab`,
          }}
        />
      ))}
    </Tabs.Navigator>
  );
}

const styles = {
  tabBar: {
    backgroundColor: c.paper,
    borderTopColor: c.line,
    paddingTop: 6,
    paddingBottom: 4,
  },
  hidden: { display: "none" as const },
  tabLabel: { fontFamily: f.medium, fontSize: 10 },
};
