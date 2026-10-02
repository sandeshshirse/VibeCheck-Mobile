import React, { useEffect } from "react";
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
import { FirebaseSessionProvider, useFirebaseSession } from "./src/services/firebase/FirebaseSession";
import { resolveAuthDestination } from "./src/services/firebase/authRouting";

const RootStack = createNativeStackNavigator();

function RootNavigation() {
  const { reduced } = useLab();
  const auth = useFirebaseSession();
  const rootScreens = {
    ...EntryScreens,
    ...AdminScreens,
    ...VPScreens,
    ...BrandScreens,
    ...GroupScreens,
    ...ClubsScreens,
  };
  if (auth.mode !== "preview") {
    const destination = resolveAuthDestination(auth);
    if (destination === "AuthLoading") {
      return (
        <View style={{ flex: 1, backgroundColor: colors.paper, justifyContent: "center", alignItems: "center", gap: 14 }}>
          <Text style={{ fontSize: 24, fontWeight: "800", color: colors.ink }}>VIBECHECK</Text>
          <ActivityIndicator color={colors.purple} />
          <Text style={{ color: colors.ink }}>Restoring your account…</Text>
        </View>
      );
    }
    const allowed = destination === "EntrySignIn"
      ? ["EntrySignInScreen", "EntryHelpScreen", "EntryPoliciesScreen"]
      : destination === "EntryColleges"
        ? ["EntryCollegesScreen", "EntryHelpScreen", "EntryPoliciesScreen"]
        : destination === "EntryPending"
          ? ["EntryPendingScreen"]
          : destination === "EntryRejected"
            ? ["EntryRejectedScreen", "EntryCollegesScreen", "EntryHelpScreen"]
            : destination === "StudentTabs"
              ? []
              : Object.keys(rootScreens).filter((name) => name.startsWith("VP"));
    return (
      <RootStack.Navigator
        key={destination}
        initialRouteName={destination}
        screenOptions={{ headerShown: false, animation: reduced ? "none" : "slide_from_right" }}
      >
        {allowed.map((name) => (
          <RootStack.Screen key={name} name={name.replace(/Screen$/, "")} component={(rootScreens as any)[name]} />
        ))}
        {destination === "StudentTabs" && <RootStack.Screen name="StudentTabs" component={StudentNavigation} />}
        {destination === "VPDashboard" && Object.entries(rootScreens).filter(([name]) => name.startsWith("VP")).map(([name, component]) => (
          <RootStack.Screen key={name} name={name.replace(/Screen$/, "")} component={component} />
        ))}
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
      <NavigationContainer
        documentTitle={{
          formatter: (_options, route) => `${route?.name || "Home"} — VibeCheck`,
        }}
      >
        <RootNavigation />
      </NavigationContainer>
    </AccountStateProviders>
  );
}

function AccountStateProviders({ children }: { children: React.ReactNode }) {
  return (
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
  );
}
