export type StudentTabName =
  | "HomeTab"
  | "DiscoverTab"
  | "TribesTab"
  | "ChatsTab"
  | "ProfileTab";

export const STUDENT_TABS: readonly {
  name: StudentTabName;
  label: string;
  icon: "home" | "search" | "tribes" | "chat" | "profile";
}[];

export const PROFILE_MENU_ITEMS: readonly {
  label: string;
  route: "Settings" | "SettingsSupport" | "SettingsAbout";
}[];

export const STUDENT_ROUTE_OWNERS: Record<string, StudentTabName>;
export const HIDDEN_TAB_BAR_ROUTES: Set<string>;
export function navigateStudentRoute(
  navigation: {
    navigate: (name: string, params?: any) => void;
    getParent?: () =>
      | {
          getState?: () => { type?: string };
          navigate: (name: string, params?: any) => void;
        }
      | undefined;
  },
  route: string,
  params?: any,
): void;
