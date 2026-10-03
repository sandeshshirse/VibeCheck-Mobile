import React from "react";
import { View, Text } from "react-native";
import { Action } from "./Primitives";
import { Icon, IconName } from "./Artwork";
import { colors as c, fonts as f } from "../theme/tokens";
export const vpTabs = [
  ["VPDashboard", "Dashboard", "home"],
  ["VPSouls", "Souls", "profile"],
  ["VPGroups", "Groups", "tribes"],
  ["VPAnalytics", "Analytics", "bolt"],
  ["VPSettings", "Settings", "settings"],
] as const;
export function VPNav({ navigation, onboardingOnly = false }: { navigation: any; onboardingOnly?: boolean }) {
  const route =
    navigation.getState()?.routes[navigation.getState()?.index]?.name;
  const area = /Soul|Request|Review|Members/.test(route)
    ? "VPSouls"
    : /Analytics|Activity|Export/.test(route)
      ? "VPAnalytics"
      : /Groups|Group$|Branding|^Brand|^GM|^CollegeInfo/.test(route)
        ? "VPGroups"
        : /Settings|Manage|Access|Profile|Notifications|Privacy|Account|Help|Logout/.test(
              route,
            )
          ? "VPSettings"
          : "VPDashboard";
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        borderTopWidth: 1,
        borderColor: c.line,
        paddingTop: 8,
      }}
    >
      {vpTabs.filter(([target]) => !onboardingOnly || target === "VPDashboard" || target === "VPSouls").map(([target, label, icon]) => (
        <Action
          key={target}
          label={`${label} tab`}
          selected={
            area === target ||
            (target === "VPDashboard" && route === "AdminDashboard")
          }
          onPress={() => navigation.navigate(target)}
          style={{
            alignItems: "center",
            flex: 1,
            minHeight: 52,
            padding: 5,
            gap: 5,
          }}
        >
          <Icon
            name={icon as IconName}
            color={c.purple}
            fill={area === target ? c.lavender : "none"}
            size={22}
          />
          <Text style={{ fontFamily: f.bold, fontSize: 10, color: c.purple }}>
            {label}
          </Text>
        </Action>
      ))}
    </View>
  );
}
