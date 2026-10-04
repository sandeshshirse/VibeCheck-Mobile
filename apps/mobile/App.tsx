import React, { useEffect, useMemo } from "react";
import { ActivityIndicator, Platform, Text, View } from "react-native";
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
import { colors } from "./src/shared/theme/tokens";
import { LabProvider, useLab } from "./src/features/dna/state/LabState";
import { ConnectionsProvider } from "./src/features/connections/state/Connections";
import { TribesProvider } from "./src/features/tribes/state/Tribes";
import { DNADetailsProvider } from "./src/features/dna/state/DNADetails";
import { DuelsProvider } from "./src/features/duels/state/Duels";
import { SettingsProvider } from "./src/features/settings/state/Settings";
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
import { StudentNavigation } from "./src/navigation/StudentNavigation";
import {
  FirebaseSessionProvider,
  useFirebaseSession,
} from "./src/services/firebase/FirebaseSession";
import { resolveAuthDestination } from "./src/services/firebase/authRouting";
import {
  StudentSetupProvider,
  useStudentSetup,
} from "./src/services/firebase/studentSetupService";
import {
  EntryFrame,
  EntryNote,
  EntryLink,
} from "./src/shared/components/EntryUI";

import { createWebLinking } from "./src/navigation/webLinking";
import { useBrowserViewport } from "./src/shared/browser/useBrowserViewport";

const RootStack = createNativeStackNavigator();
function StudentSetupErrorScreen({ navigation }: any) {
  const setup = useStudentSetup();
  const auth = useFirebaseSession();
  return (
    <EntryFrame navigation={navigation} title="PROFILE SETUP UNAVAILABLE">
      <EntryNote>{setup.error}</EntryNote>
      {auth.error ? <EntryNote>{auth.error}</EntryNote> : null}
      <EntryLink label="Retry profile loading" onPress={setup.retry} />
      <EntryLink
        label="Sign out"
        disabled={auth.busy}
        onPress={() => auth.signOut().catch(() => undefined)}
      />
    </EntryFrame>
  );
}

function RootNavigation() {
  const { reduced } = useLab();
  const auth = useFirebaseSession();
  const setup = useStudentSetup();
  const rootScreens = {
    ...EntryScreens,
    ...AdminScreens,
    ...VPScreens,
    ...BrandScreens,
    ...GroupScreens,
    ...ClubsScreens,
  };
  if (auth.mode !== "preview") {
    const destination = resolveAuthDestination(auth, setup.destination);
    if (destination === "StudentSetupError")
      return (
        <RootStack.Navigator
          key={destination}
          screenOptions={{ headerShown: false }}
        >
          <RootStack.Screen
            name="StudentSetupError"
            component={StudentSetupErrorScreen}
          />
        </RootStack.Navigator>
      );
    if (
      destination === "AuthLoading" ||
      destination === "StudentSetupLoading"
    ) {
      return (
        <View
          style={{
            flex: 1,
            backgroundColor: colors.paper,
            justifyContent: "center",
            alignItems: "center",
            gap: 14,
          }}
        >
          <Text style={{ fontSize: 24, fontWeight: "800", color: colors.ink }}>
            VIBECHECK
          </Text>
          <ActivityIndicator color={colors.purple} />
          <Text style={{ color: colors.ink }}>
            {destination === "AuthLoading"
              ? "Restoring your account…"
              : "Loading your student profile…"}
          </Text>
        </View>
      );
    }
    const allowed =
      destination === "EntryProfile"
        ? [
            "EntryProfileScreen",
            "EntryAvatarScreen",
            "EntryProfilePreviewScreen",
          ]
        : ["EntryVibeIntro", "EntryVibeQuestion", "EntryVibeResult"].includes(
              destination,
            )
          ? [
              "EntryVibeIntroScreen",
              "EntryVibeQuestionScreen",
              "EntryVibeResultScreen",
            ]
          : destination === "EntrySignIn"
            ? ["EntrySignInScreen", "EntryHelpScreen", "EntryPoliciesScreen"]
            : destination === "EntryColleges"
              ? [
                  "EntryCollegesScreen",
                  "EntryIDScreen",
                  "EntryConfirmScreen",
                  "EntryHelpScreen",
                  "EntryPoliciesScreen",
                ]
              : destination === "EntryPending"
                ? ["EntryPendingScreen"]
                : destination === "EntryRejected"
                  ? [
                      "EntryRejectedScreen",
                      "EntryCollegesScreen",
                      "EntryIDScreen",
                      "EntryConfirmScreen",
                      "EntryHelpScreen",
                    ]
                  : destination === "StudentTabs"
                    ? []
                    : ["VPDashboardScreen", "VPSoulsScreen"];
    return (
      <RootStack.Navigator
        key={destination}
        initialRouteName={destination}
        screenOptions={{
          headerShown: false,
          animation: reduced ? "none" : "slide_from_right",
        }}
      >
        {allowed.map((name) => (
          <RootStack.Screen
            key={name}
            navigationKey={destination}
            name={name.replace(/Screen$/, "")}
            component={(rootScreens as any)[name]}
          />
        ))}
        {destination === "StudentTabs" && (
          <RootStack.Screen
            navigationKey={destination}
            name="StudentTabs"
            component={StudentNavigation}
          />
        )}
      </RootStack.Navigator>
    );
  }
  return (
    <RootStack.Navigator
      initialRouteName="EntrySplash"
      screenOptions={{
        headerShown: false,
        animation: reduced ? "none" : "slide_from_right",
      }}
    >
      {Object.entries(rootScreens)
        .filter(([name]) => name !== "EntryHomeScreen")
        .map(([name, component]) => (
          <RootStack.Screen
            key={name}
            name={name.replace(/Screen$/, "")}
            component={component}
          />
        ))}
      <RootStack.Screen name="StudentTabs" component={StudentNavigation} />
    </RootStack.Navigator>
  );
}

export default function App() {
  useBrowserViewport();
  const [loaded, error] = useFonts({
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_700Bold,
    Oswald_600SemiBold,
  });
  useEffect(() => {
    if (Platform.OS !== "web") return;
    const style = document.createElement("style");
    style.textContent = `html,body,#root{height:100%;height:var(--vibe-viewport-height,100dvh);margin:0;background:${colors.mint}}*{box-sizing:border-box;scrollbar-color:${colors.muted} ${colors.paper};scrollbar-width:thin}::-webkit-scrollbar{width:7px}::-webkit-scrollbar-thumb{background:${colors.muted};border-radius:8px}::-webkit-scrollbar-track{background:${colors.paper}}[role=button]:focus-visible,input:focus-visible,textarea:focus-visible{outline:3px solid ${colors.purple};outline-offset:3px}[role=button]:not([aria-disabled=true]){cursor:pointer}[aria-modal=true]{height:var(--vibe-viewport-height,100dvh);bottom:auto!important}input,textarea{font-size:16px!important;scroll-margin-block:80px}textarea{resize:none}@media(forced-colors:active){*{scrollbar-color:auto}}`;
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
      <FirebaseSessionProvider>
        <AccountNavigationState />
      </FirebaseSessionProvider>
    </SafeAreaProvider>
  );
}

/** A UID change clears feature providers and the complete navigation history. */
function AccountNavigationState() {
  const auth = useFirebaseSession();
  return (
    <AccountStateProviders key={auth.session?.uid ?? "signed-out"}>
      <AccountNavigationHost />
    </AccountStateProviders>
  );
}

/** Reset the container only when the trusted root gate changes; tab updates
 * and ordinary browsing keep their complete navigation history. */
function AccountNavigationHost() {
  const auth = useFirebaseSession();
  const setup = useStudentSetup();
  const destination = resolveAuthDestination(auth, setup.destination);
  const linking = useMemo(
    () =>
      Platform.OS === "web"
        ? createWebLinking(
            destination,
            Object.keys({
              ...EntryScreens,
              ...AdminScreens,
              ...VPScreens,
              ...BrandScreens,
              ...GroupScreens,
              ...ClubsScreens,
            })
              .filter((name) => name !== "EntryHomeScreen")
              .map((name) => name.replace(/Screen$/, "")),
          )
        : undefined,
    [destination],
  );
  return (
    <NavigationContainer
      key={destination}
      linking={linking}
      documentTitle={{
        formatter: (_options, route) => `${route?.name || "Home"} — VibeCheck`,
      }}
    >
      <RootNavigation />
    </NavigationContainer>
  );
}

function AccountStateProviders({ children }: { children: React.ReactNode }) {
  return (
    <StudentSetupProvider>
      <LabProvider>
        <ConnectionsProvider>
          <TribesProvider>
            <DNADetailsProvider>
              <DuelsProvider>
                <SettingsProvider>
                  <OnboardingProvider>
                    <AdminProvider>
                      <VPProvider>
                        <CommunityDNAProvider>{children}</CommunityDNAProvider>
                      </VPProvider>
                    </AdminProvider>
                  </OnboardingProvider>
                </SettingsProvider>
              </DuelsProvider>
            </DNADetailsProvider>
          </TribesProvider>
        </ConnectionsProvider>
      </LabProvider>
    </StudentSetupProvider>
  );
}
