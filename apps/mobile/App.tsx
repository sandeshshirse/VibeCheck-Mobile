import React, { useEffect } from "react";
import { Platform, View, Text, ActivityIndicator } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { useFonts } from "expo-font";
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
} from "@expo-google-fonts/space-grotesk";
import { Oswald_600SemiBold } from "@expo-google-fonts/oswald";
import { ProfileScreen } from "./src/features/profile/screens/ProfileScreen";
import { colors } from "./src/shared/theme/tokens";
import { LabProvider, useLab } from "./src/features/dna/state/LabState";
import {
  LabScreen,
  CategoriesScreen,
  CategoryScreen,
  WebScreen,
  QuestionsScreen,
  ResultScreen,
} from "./src/features/dna/screens/LabScreens";
import {
  DiscoverScreen,
  StudentScreen,
} from "./src/features/discovery/screens/DiscoverScreens";
import { ConnectionsProvider } from "./src/features/connections/state/Connections";
import {
  RequestsScreen,
  FriendsScreen,
  FriendRoundScreen,
} from "./src/features/connections/screens/ConnectionsScreens";
import { RoundPlayScreen } from "./src/features/friend-rounds/screens/RoundScreens";
import { TribesProvider } from "./src/features/tribes/state/Tribes";
import {
  TribesScreen,
  TribeRoomScreen,
  CreateTribePlanScreen,
  TribePlanScreen,
} from "./src/features/tribes/screens/TribeScreens";
import {
  ProfileDNAScreen,
  ExploreTagsScreen,
  VibePeekScreen,
} from "./src/features/profile/screens/ProfileFlowScreens";
import { DNADetailsProvider } from "./src/features/dna/state/DNADetails";
import {
  DNAOverviewScreen,
  EditDNAScreen,
  DNACategoryViewScreen,
  DNARingsScreen,
  DNAMiniScreen,
} from "./src/features/dna/screens/DNAExtraScreens";
import { DuelsProvider } from "./src/features/duels/state/Duels";
import {
  DuelStartScreen,
  DuelCategoriesScreen,
  DuelOpponentsScreen,
  DuelLobbyScreen,
  DuelQuestionScreen,
  DuelRevealScreen,
  DuelResultScreen,
  DuelBoardScreen,
} from "./src/features/duels/screens/DuelScreens";
import { SettingsProvider } from "./src/features/settings/state/Settings";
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
} from "./src/features/settings/screens/SettingsScreens";
import { OnboardingProvider } from "./src/features/onboarding/state/Onboarding";
import * as EntryScreens from "./src/features/onboarding/screens/EntryScreens";
import { AdminProvider } from "./src/features/admin-onboarding/state/Admin";
import * as AdminScreens from "./src/features/admin-onboarding/screens/AdminScreens";
import { CommunityDNAProvider } from "./src/features/dna/state/CommunityDNA";
import { VPProvider } from "./src/features/vp-control/state/VP";
import * as BrandScreens from "./src/features/branding/screens/BrandScreens";
import * as GroupScreens from "./src/features/group-management/screens/GroupScreens";
import * as VPScreens from "./src/features/vp-control/screens/VPScreens";
import * as ClubsScreens from "./src/features/clubs/screens/ClubsScreen";
const Stack = createNativeStackNavigator();
function MotionStack({ children }: { children: React.ReactElement<any> }) {
  const { reduced } = useLab();
  return React.cloneElement(children, {
    screenOptions: {
      headerShown: false,
      animation: reduced ? "none" : "slide_from_right",
    },
  });
}
export default function App() {
  const [loaded, error] = useFonts({
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
    Oswald_600SemiBold,
  });
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const style = document.createElement("style");
    style.textContent = `html,body,#root{height:100%;margin:0;background:${colors.mint}}*{box-sizing:border-box;scrollbar-color:${colors.muted} ${colors.paper};scrollbar-width:thin}::-webkit-scrollbar{width:7px}::-webkit-scrollbar-thumb{background:${colors.muted};border-radius:8px}::-webkit-scrollbar-track{background:${colors.paper}}[role=button]:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid ${colors.purple};outline-offset:3px}[role=button]:not([aria-disabled=true]){cursor:pointer}textarea{resize:none}@media(forced-colors:active){*{scrollbar-color:auto}}`;
    document.head.appendChild(style);
    return () => style.remove();
  }, []);
  if (!loaded && !error)
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.paper,
          justifyContent: "center",
          alignItems: "center",
          gap: 20,
        }}
      >
        <Text style={{ fontSize: 24, fontWeight: "800" }}>VIBECHECK</Text>
        <ActivityIndicator color={colors.purple} />
      </View>
    );
  return (
    <SafeAreaProvider>
      <LabProvider>
        <ConnectionsProvider>
          <TribesProvider>
            <DNADetailsProvider>
              <DuelsProvider>
                <SettingsProvider>
                  <OnboardingProvider>
                    <AdminProvider>
                      <VPProvider>
                        <CommunityDNAProvider>
                          <NavigationContainer
                            documentTitle={{
                              formatter: (_options, route) =>
                                `${route?.name || "Profile"} — VibeCheck`,
                            }}
                          >
                            <MotionStack>
                              <Stack.Navigator
                                initialRouteName="EntrySplash"
                                screenOptions={{ headerShown: false }}
                              >
                                {Object.entries({
                                  ...EntryScreens,
                                  ...AdminScreens,
                                  ...VPScreens,
                                  ...BrandScreens,
                                  ...GroupScreens,
                                  ...ClubsScreens,
                                }).map(([name, component]) => (
                                  <Stack.Screen
                                    key={name}
                                    name={name.replace(/Screen$/, "")}
                                    component={component}
                                  />
                                ))}
                                <Stack.Screen
                                  name="Settings"
                                  component={SettingsHomeScreen}
                                />
                                <Stack.Screen
                                  name="SettingsPrivacy"
                                  component={SettingsPrivacyScreen}
                                />
                                <Stack.Screen
                                  name="SettingsNotifications"
                                  component={SettingsNotificationsScreen}
                                />
                                <Stack.Screen
                                  name="SettingsQuiet"
                                  component={SettingsQuietScreen}
                                />
                                <Stack.Screen
                                  name="SettingsLab"
                                  component={SettingsLabScreen}
                                />
                                <Stack.Screen
                                  name="SettingsInsights"
                                  component={SettingsInsightsScreen}
                                />
                                <Stack.Screen
                                  name="SettingsRetake"
                                  component={SettingsRetakeScreen}
                                />
                                <Stack.Screen
                                  name="SettingsTribes"
                                  component={SettingsTribesScreen}
                                />
                                <Stack.Screen
                                  name="SettingsSafety"
                                  component={SettingsSafetyScreen}
                                />
                                <Stack.Screen
                                  name="SettingsAccount"
                                  component={SettingsAccountScreen}
                                />
                                <Stack.Screen
                                  name="SettingsAppearance"
                                  component={SettingsAppearanceScreen}
                                />
                                <Stack.Screen
                                  name="SettingsWellbeing"
                                  component={SettingsWellbeingScreen}
                                />
                                <Stack.Screen
                                  name="SettingsData"
                                  component={SettingsDataScreen}
                                />
                                <Stack.Screen
                                  name="SettingsPermissions"
                                  component={SettingsPermissionsScreen}
                                />
                                <Stack.Screen
                                  name="SettingsSupport"
                                  component={SettingsSupportScreen}
                                />
                                <Stack.Screen
                                  name="SettingsFeedback"
                                  component={SettingsFeedbackScreen}
                                />
                                <Stack.Screen
                                  name="SettingsInfo"
                                  component={SettingsInfoScreen}
                                />
                                <Stack.Screen
                                  name="SettingsAbout"
                                  component={SettingsAboutScreen}
                                />
                                <Stack.Screen
                                  name="SettingsDanger"
                                  component={SettingsDangerScreen}
                                />
                                <Stack.Screen
                                  name="SettingsLogout"
                                  component={SettingsLogoutScreen}
                                />
                                <Stack.Screen
                                  name="PreviewWelcome"
                                  component={PreviewWelcomeScreen}
                                />
                                <Stack.Screen
                                  name="DuelStart"
                                  component={DuelStartScreen}
                                />
                                <Stack.Screen
                                  name="DuelCategories"
                                  component={DuelCategoriesScreen}
                                />
                                <Stack.Screen
                                  name="DuelOpponents"
                                  component={DuelOpponentsScreen}
                                />
                                <Stack.Screen
                                  name="DuelLobby"
                                  component={DuelLobbyScreen}
                                />
                                <Stack.Screen
                                  name="DuelQuestion"
                                  component={DuelQuestionScreen}
                                />
                                <Stack.Screen
                                  name="DuelReveal"
                                  component={DuelRevealScreen}
                                />
                                <Stack.Screen
                                  name="DuelResult"
                                  component={DuelResultScreen}
                                />
                                <Stack.Screen
                                  name="DuelBoard"
                                  component={DuelBoardScreen}
                                />
                                <Stack.Screen
                                  name="Tribes"
                                  component={TribesScreen}
                                />
                                <Stack.Screen
                                  name="TribeRoom"
                                  component={TribeRoomScreen}
                                />
                                <Stack.Screen
                                  name="CreateTribePlan"
                                  component={CreateTribePlanScreen}
                                />
                                <Stack.Screen
                                  name="TribePlan"
                                  component={TribePlanScreen}
                                />
                                <Stack.Screen
                                  name="DNAOverview"
                                  component={DNAOverviewScreen}
                                />
                                <Stack.Screen
                                  name="EditDNA"
                                  component={EditDNAScreen}
                                />
                                <Stack.Screen
                                  name="DNACategoryView"
                                  component={DNACategoryViewScreen}
                                />
                                <Stack.Screen
                                  name="DNARings"
                                  component={DNARingsScreen}
                                />
                                <Stack.Screen
                                  name="DNAMini"
                                  component={DNAMiniScreen}
                                />
                                <Stack.Screen
                                  name="ProfileDNA"
                                  component={ProfileDNAScreen}
                                />
                                <Stack.Screen
                                  name="ExploreTags"
                                  component={ExploreTagsScreen}
                                />
                                <Stack.Screen
                                  name="VibePeek"
                                  component={VibePeekScreen}
                                />
                                <Stack.Screen
                                  name="Profile"
                                  component={ProfileScreen}
                                />
                                <Stack.Screen
                                  name="Discover"
                                  component={DiscoverScreen}
                                />
                                <Stack.Screen
                                  name="Student"
                                  component={StudentScreen}
                                />
                                <Stack.Screen
                                  name="Requests"
                                  component={RequestsScreen}
                                />
                                <Stack.Screen
                                  name="Friends"
                                  component={FriendsScreen}
                                />
                                <Stack.Screen
                                  name="RoundPlay"
                                  component={RoundPlayScreen}
                                />
                                <Stack.Screen
                                  name="FriendRound"
                                  component={FriendRoundScreen}
                                />
                                <Stack.Screen
                                  name="Lab"
                                  component={LabScreen}
                                />
                                <Stack.Screen
                                  name="Categories"
                                  component={CategoriesScreen}
                                />
                                <Stack.Screen
                                  name="Category"
                                  component={CategoryScreen}
                                />
                                <Stack.Screen
                                  name="Web"
                                  component={WebScreen}
                                />
                                <Stack.Screen
                                  name="Questions"
                                  component={QuestionsScreen}
                                />
                                <Stack.Screen
                                  name="Result"
                                  component={ResultScreen}
                                />
                              </Stack.Navigator>
                            </MotionStack>
                          </NavigationContainer>
                        </CommunityDNAProvider>
                      </VPProvider>
                    </AdminProvider>
                  </OnboardingProvider>
                </SettingsProvider>
              </DuelsProvider>
            </DNADetailsProvider>
          </TribesProvider>
        </ConnectionsProvider>
      </LabProvider>
    </SafeAreaProvider>
  );
}
