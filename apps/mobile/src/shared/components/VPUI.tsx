import React, { useState, useEffect } from "react";
import { View, Text, Switch, Platform, TextInput } from "react-native";
import { usePreventRemove, useIsFocused } from "@react-navigation/native";
import { AdminFrame } from "./AdminUI";
import { EntryLink, entryStyles as s, EntryField } from "./EntryUI";
import { Action, Sheet, PrimaryAction } from "./Primitives";
import { VPSticker, VPArt } from "./VPArtwork";
import {
  useVP,
  Permission,
  souls,
  OWNER,
} from "../../features/vp-control/state/VP";
import { useAdmin } from "../../features/admin-onboarding/state/Admin";
import { colors as c, fonts as f } from "../theme/tokens";
export function useCampusSouls() {
  const a = useAdmin(),
    v = useVP();
  return souls.filter(
    (s) =>
      !v.data.removed.includes(s.id) &&
      !a.data.removed.includes(s.id) &&
      (s.id === OWNER ||
        s.id.startsWith("member-") ||
        a.data.requests.some((r) => r.id === s.id && r.status === "approved")),
  );
}
export function VPFrame({
  navigation,
  title,
  children,
  action,
  onAction,
  permission,
  publicView = false,
  backendAuthorized = false,
  disabled = false,
}: {
  navigation: any;
  title: string;
  children: React.ReactNode;
  action?: string;
  onAction?: () => void;
  permission?: Permission;
  publicView?: boolean;
  backendAuthorized?: boolean;
  disabled?: boolean;
}) {
  const v = useVP(),
    focused = useIsFocused();
  const denied = !backendAuthorized && !!permission && !v.can(permission);
  return (
    <AdminFrame
      navigation={navigation}
      title={title}
      portal={!publicView}
      publicView={publicView}
      backendAuthorized={backendAuthorized}
      action={action}
      disabled={disabled || denied || v.busy || !v.ready}
      onAction={v.busy || !v.ready ? () => {} : onAction}
    >
      <Text style={[s.small, { marginBottom: 12 }]}>
        {backendAuthorized
          ? "VP · access is checked by the server"
          : publicView
          ? "COMMUNITY DNA"
          : `VP · ${v.data.actor === OWNER ? "CREATOR / PERMANENT SEAT" : souls.find((s) => s.id === v.data.actor)?.name} · ${v.data.vps.length}/3 seats`}
      </Text>
      {!v.ready ? (
        <Text style={s.text}>Loading VP controls…</Text>
      ) : denied ? (
        <>
          <VPHold />
          <EntryLink
            label="Return to VP dashboard"
            onPress={() => navigation.navigate("VPDashboard")}
          />
        </>
      ) : (
        children
      )}
      {!backendAuthorized && focused && v.error && (
        <Text role="alert" style={s.error}>
          {v.error}
        </Text>
      )}
      {!backendAuthorized && <Text style={s.small} accessibilityLiveRegion="polite">
        {focused ? (v.busy ? "Saving VP controls…" : v.status) : ""}
      </Text>}
    </AdminFrame>
  );
}
function VPHold() {
  return (
    <Text style={s.text}>
      Your delegated VP role cannot use this section. Ask the creator for
      access. Private messages are unavailable to every VP.
    </Text>
  );
}
export function VPTile({
  label,
  kind,
  onPress,
  tint = c.lavender,
  disabled = false,
}: {
  label: string;
  kind: VPArt;
  onPress: () => void;
  tint?: string;
  disabled?: boolean;
}) {
  return (
    <Action
      label={label}
      onPress={onPress}
      disabled={disabled}
      style={{
        backgroundColor: tint,
        borderWidth: 1.5,
        borderColor: c.ink,
        borderRadius: 16,
        minHeight: 130,
        padding: 15,
        alignItems: "center",
        justifyContent: "center",
        gap: 10,
        width: "100%",
      }}
    >
      <VPSticker kind={kind} size={48} />
      <Text style={[s.bold, { textAlign: "center", fontSize: 14 }]}>
        {label}
      </Text>
    </Action>
  );
}
export function Choices({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (v: string) => void;
}) {
  return (
    <View style={{ marginBottom: 18 }}>
      <Text style={s.label}>{label}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {options.map((o) => (
          <Action
            key={o}
            label={`${label}: ${o}`}
            selected={value === o}
            onPress={() => onChange(o)}
            style={[
              s.chip,
              {
                minHeight: 44,
                justifyContent: "center",
                backgroundColor: value === o ? c.lavender : c.white,
              },
            ]}
          >
            <Text style={s.bold}>
              {value === o ? "✓ " : ""}
              {o}
            </Text>
          </Action>
        ))}
      </View>
    </View>
  );
}
export function VPToggle({
  label,
  value,
  onChange,
  disabled = false,
}: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View style={[s.row, { marginBottom: 15 }]}>
      <Text style={[s.text, { flex: 1 }]}>{label}</Text>
      <Switch
        accessibilityLabel={label}
        value={value}
        disabled={disabled}
        onValueChange={onChange}
        trackColor={{ false: c.line, true: c.purple }}
        thumbColor={c.white}
        {...(Platform.OS === "web" ? { activeThumbColor: c.white } : {})}
      />
    </View>
  );
}
export { useVPDirty } from "./VPDirty";
