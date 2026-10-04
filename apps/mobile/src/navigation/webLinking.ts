import {
  getStateFromPath,
  getPathFromState,
  type LinkingOptions,
} from "@react-navigation/native";
import { STUDENT_ROUTE_OWNERS } from "./studentRoutes.cjs";

const slug = (name: string) =>
  name.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
const roots: Record<string, string[]> = {
  EntrySignIn: ["EntrySignIn", "EntryHelp", "EntryPolicies"],
  EntryColleges: [
    "EntryColleges",
    "EntryID",
    "EntryConfirm",
    "EntryHelp",
    "EntryPolicies",
  ],
  EntryPending: ["EntryPending"],
  EntryRejected: [
    "EntryRejected",
    "EntryColleges",
    "EntryID",
    "EntryConfirm",
    "EntryHelp",
  ],
  EntryProfile: ["EntryProfile", "EntryAvatar", "EntryProfilePreview"],
  EntryVibeIntro: ["EntryVibeIntro", "EntryVibeQuestion", "EntryVibeResult"],
  EntryVibeQuestion: ["EntryVibeIntro", "EntryVibeQuestion", "EntryVibeResult"],
  EntryVibeResult: ["EntryVibeIntro", "EntryVibeQuestion", "EntryVibeResult"],
  VPDashboard: ["VPDashboard", "VPSouls"],
  StudentSetupError: ["StudentSetupError"],
};

/** URLs describe navigation only. The existing trusted root gate owns access.
 * No saved navigation state or private form fields are restored from a URL. */
export function createWebLinking(
  destination: string,
  previewRoutes: string[],
): LinkingOptions<any> {
  const screens: Record<string, any> = {};
  const student = destination === "StudentTabs" || destination === "Preview";
  if (student) {
    const tabs: Record<string, any> = {};
    const first: Record<string, string> = {
      HomeTab: "Home",
      DiscoverTab: "Discover",
      TribesTab: "Tribes",
      ChatsTab: "Chats",
      ProfileTab: "Profile",
    };
    for (const [route, tab] of Object.entries(STUDENT_ROUTE_OWNERS)) {
      // The development-only onboarding preview never becomes a connected URL entry.
      if (route === "PreviewWelcome" && destination !== "Preview") continue;
      tabs[tab] ??= {
        path: slug(tab.replace(/Tab$/, "")),
        initialRouteName: first[tab],
        screens: {},
      };
      tabs[tab].screens[route] = {
        path: route === first[tab] ? "" : slug(route),
        parse: { index: Number },
      };
    }
    screens.StudentTabs = { path: "student", screens: tabs };
  }
  for (const name of destination === "Preview"
    ? previewRoutes
    : roots[destination] || []) {
    screens[name] = name === "EntrySplash" ? "" : slug(name);
  }
  const config = { screens };
  return {
    prefixes: [],
    enabled: !["AuthLoading", "StudentSetupLoading"].includes(destination),
    config,
    getStateFromPath(path, options) {
      // Arbitrary query keys must never hydrate drafts or select another account.
      const clean = path.split("?")[0];
      const state = getStateFromPath(clean, options);
      const params = new URLSearchParams(path.split("?")[1] || "");
      let route: any = state?.routes.at(-1);
      while (route?.state) route = route.state.routes.at(-1);
      if (route) {
        const id = params.get("id"),
          index = params.get("index");
        route.params = {
          ...(id && /^[a-zA-Z0-9_-]{1,80}$/.test(id) ? { id } : {}),
          ...(index && /^\d{1,3}$/.test(index) ? { index: Number(index) } : {}),
        };
      }
      return state;
    },
    getPathFromState(state, options) {
      const sanitize = (value: any): any => ({
        ...value,
        routes: value.routes.map((route: any) => ({
          ...route,
          params: {
            ...(typeof route.params?.id === "string" &&
            /^[a-zA-Z0-9_-]{1,80}$/.test(route.params.id)
              ? { id: route.params.id }
              : {}),
            ...(Number.isInteger(route.params?.index)
              ? { index: route.params.index }
              : {}),
          },
          ...(route.state ? { state: sanitize(route.state) } : {}),
        })),
      });
      return getPathFromState(sanitize(state), options);
    },
  };
}
