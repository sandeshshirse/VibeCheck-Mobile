import React, { useState } from "react";
import {
  View,
  Text,
  Switch,
  StyleSheet,
  ActivityIndicator,
  Platform,
} from "react-native";
import { Frame } from "../../features/dna/screens/LabScreens";
import { Action, PrimaryAction, Sheet } from "./Primitives";
import { Icon } from "./Artwork";
import { SettingsArt, SettingsSticker } from "./SettingsArtwork";
import {
  useSettings,
  SettingsData,
} from "../../features/settings/state/Settings";
import { colors as c, fonts as f } from "../theme/tokens";
export const settingsStyles = StyleSheet.create({
  body: { fontFamily: f.body, fontSize: 14, lineHeight: 22, color: c.ink },
  small: { fontFamily: f.medium, fontSize: 12, lineHeight: 19, color: c.ink },
  bold: { fontFamily: f.bold, fontSize: 14, lineHeight: 22, color: c.ink },
  title: { fontFamily: f.display, fontSize: 26, lineHeight: 34, color: c.ink },
  card: {
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 22,
    padding: 18,
    gap: 14,
    marginBottom: 22,
  },
  row: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    minHeight: 58,
    borderBottomWidth: 1,
    borderBottomColor: c.line,
    paddingVertical: 12,
  },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 18 },
  option: {
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 14,
    padding: 14,
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 10,
  },
  input: {
    fontFamily: f.body,
    fontSize: 14,
    lineHeight: 22,
    color: c.ink,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 14,
    minHeight: 52,
    padding: 14,
  },
  error: {
    fontFamily: f.medium,
    fontSize: 13,
    lineHeight: 20,
    color: c.error,
    marginVertical: 10,
  },
  nav: { flexDirection: "row", justifyContent: "space-around", gap: 8 },
  navItem: { alignItems: "center", minHeight: 44, padding: 5, gap: 3 },
  status: {
    minHeight: 20,
    fontFamily: f.medium,
    fontSize: 12,
    lineHeight: 19,
    color: c.ink,
    marginBottom: 12,
  },
});
const s = settingsStyles;
export function SettingsFrame({
  navigation,
  title,
  subtitle,
  children,
  footer,
  keyboard = false,
}: {
  navigation: any;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  keyboard?: boolean;
}) {
  const { ready, error, status, busy } = useSettings();
  return (
    <Frame
      navigation={navigation}
      title={title}
      subtitle={subtitle}
      brand="VIBECHECK / SETTINGS"
      keyboard={keyboard}
      footer={
        <View style={{ gap: 10 }}>
          {footer}
          <View style={s.nav}>
            {[
              ["Settings", "settings", "Settings home"],
              ["Tribes", "tribes", "Browse Tribes"],
              ["Profile", "profile", "My profile"],
            ].map(([route, icon, label]) => (
              <Action
                key={route}
                label={label}
                onPress={() => navigation.navigate(route)}
                style={s.navItem}
              >
                <Icon name={icon as any} size={21} />
                <Text style={s.small}>{route}</Text>
              </Action>
            ))}
          </View>
        </View>
      }
    >
      {!ready ? (
        <ActivityIndicator
          color={c.purple}
          accessibilityLabel="Loading settings"
        />
      ) : (
        <>
          <Text style={s.small}>SETTINGS PREVIEW · saved on this device</Text>
          {error && (
            <Text accessibilityRole="alert" style={s.error}>
              {error}
            </Text>
          )}
          <Text accessibilityLiveRegion="polite" style={s.status}>
            {busy ? "Saving…" : status || " "}
          </Text>
          {children}
        </>
      )}
    </Frame>
  );
}
export function SettingsRow({
  art,
  label,
  detail,
  onPress,
  disabled = false,
  tone,
}: {
  art: SettingsArt;
  label: string;
  detail?: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: string;
}) {
  return (
    <Action
      label={label}
      onPress={onPress}
      disabled={disabled}
      style={[
        s.row,
        tone && {
          backgroundColor: tone,
          paddingHorizontal: 10,
          borderRadius: 12,
        },
      ]}
    >
      <SettingsSticker name={art} size={32} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={s.bold}>{label}</Text>
        {detail && <Text style={s.small}>{detail}</Text>}
      </View>
      <Icon name="arrow" size={18} />
    </Action>
  );
}
export function SettingsToggle({
  art,
  label,
  detail,
  value,
  onChange,
  disabled = false,
}: {
  art: SettingsArt;
  label: string;
  detail?: string;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  const { busy, ready } = useSettings();
  return (
    <View style={s.row}>
      <SettingsSticker name={art} size={32} />
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={s.bold}>{label}</Text>
        {detail && <Text style={s.small}>{detail}</Text>}
      </View>
      <Switch
        accessibilityLabel={label}
        value={value}
        disabled={disabled || busy || !ready}
        onValueChange={onChange}
        trackColor={{ false: c.line, true: c.purple }}
        thumbColor={c.paper}
        {...(Platform.OS === "web" ? { activeThumbColor: c.paper } : {})}
      />
    </View>
  );
}
export function PreferenceChoice({
  label,
  art,
  field,
  choices,
  detail,
}: {
  label: string;
  art: SettingsArt;
  field: keyof SettingsData;
  choices: string[];
  detail?: string;
}) {
  const { prefs, busy, update, error } = useSettings();
  const [open, setOpen] = useState(false);
  return (
    <>
      <SettingsRow
        art={art}
        label={label}
        detail={`${String(prefs[field])}${detail ? " · " + detail : ""}`}
        onPress={() => setOpen(true)}
      />
      <Sheet
        visible={open}
        title={label}
        onClose={() => !busy && setOpen(false)}
      >
        <Text style={s.body}>
          Audience preference for the planned account system. This preview
          cannot control who sees a real account.
        </Text>
        {choices.map((x) => (
          <Action
            key={x}
            label={`${label}: ${x}`}
            selected={prefs[field] === x}
            disabled={busy}
            onPress={async () => {
              if (await update((p) => ({ ...p, [field]: x }))) setOpen(false);
            }}
            style={[
              s.option,
              prefs[field] === x && { backgroundColor: c.yellow },
            ]}
          >
            <Text style={[s.bold, { flex: 1 }]}>{x}</Text>
            {prefs[field] === x && <Icon name="check" />}
          </Action>
        ))}
        {error && (
          <Text accessibilityRole="alert" style={s.error}>
            {error}
          </Text>
        )}
      </Sheet>
    </>
  );
}
