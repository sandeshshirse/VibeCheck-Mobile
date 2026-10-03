import { useIsFocused } from "@react-navigation/native";
import React, { useRef } from "react";
import {
  Text,
  View,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Frame } from "../../features/dna/screens/LabScreens";
import {
  useOnboarding,
  EntryStage,
} from "../../features/onboarding/state/Onboarding";
import { Action, PrimaryAction } from "./Primitives";
import { colors as c, fonts as f } from "../theme/tokens";
import { EntryScatter } from "./EntryArtwork";
export const entryStyles = StyleSheet.create({
  card: {
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 16,
    padding: 17,
    backgroundColor: c.paper,
    marginBottom: 14,
    gap: 9,
  },
  text: { fontFamily: f.body, fontSize: 15, lineHeight: 23, color: c.ink },
  small: { fontFamily: f.body, fontSize: 12, lineHeight: 18, color: c.muted },
  bold: { fontFamily: f.bold, fontSize: 16, color: c.ink },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  label: { fontFamily: f.bold, fontSize: 13, color: c.ink, marginBottom: 7 },
  input: {
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 12,
    padding: 13,
    minHeight: 48,
    fontFamily: f.body,
    fontSize: 16,
    color: c.ink,
    backgroundColor: c.white,
  },
  error: {
    fontFamily: f.medium,
    color: c.error,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 6,
  },
  link: {
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 12,
    padding: 14,
    minHeight: 48,
    alignItems: "center",
    marginVertical: 6,
  },
  buttonText: { fontFamily: f.bold, fontSize: 14, color: c.ink },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  choice: {
    width: "100%",
    minHeight: 145,
    borderWidth: 1.7,
    borderColor: c.ink,
    borderRadius: 14,
    padding: 13,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
  },
  chip: {
    backgroundColor: c.lavender,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 9,
    padding: 8,
  },
  chipText: { fontFamily: f.medium, fontSize: 12, color: c.ink },
});
export function EntryFrame({
  navigation,
  title,
  subtitle,
  children,
  action,
  onAction,
  disabled = false,
}: {
  navigation: any;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  action?: string;
  onAction?: () => void;
  disabled?: boolean;
}) {
  const { ready, busy, error, data } = useOnboarding();
  const focused = useIsFocused();
  return (
    <Frame
      navigation={navigation}
      title={title}
      subtitle={subtitle}
      brand={
        data.role === "creator"
          ? "VIBECHECK / CREATOR CHAPTER"
          : "VIBECHECK / YOUR FIRST CHAPTER"
      }
      tone={data.role === "creator" ? "admin" : "student"}
      keyboard
      footer={
        action && (
          <PrimaryAction
            label={action}
            tone={data.role === "creator" ? "admin" : "student"}
            onPress={onAction || (() => {})}
            disabled={!ready || busy || disabled}
          />
        )
      }
    >
      {!ready ? (
        <ActivityIndicator
          accessibilityLabel="Loading onboarding"
          color={c.purple}
        />
      ) : (
        children
      )}
      {busy && focused && (
        <Text accessibilityLiveRegion="polite" style={entryStyles.small}>
          Saving your preview…
        </Text>
      )}
      {error && focused && (
        <Text
          accessibilityLiveRegion="assertive"
          role="alert"
          style={entryStyles.error}
        >
          {error}
        </Text>
      )}
      <EntryScatter />
    </Frame>
  );
}
export function EntryLink({
  label,
  onPress,
  tint = c.paper,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  tint?: string;
  disabled?: boolean;
}) {
  return (
    <Action
      label={label}
      onPress={onPress}
      disabled={disabled}
      style={[entryStyles.link, { backgroundColor: tint }]}
    >
      <Text style={entryStyles.buttonText}>{label}</Text>
    </Action>
  );
}
export function EntryField({
  label,
  value,
  onChange,
  error = "",
  multiline = false,
  keyboardType = "default",
  maxLength = 100,
  inputRef,
  secureTextEntry = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  multiline?: boolean;
  keyboardType?: any;
  maxLength?: number;
  inputRef?: React.RefObject<TextInput | null>;
  secureTextEntry?: boolean;
}) {
  const fieldId = React.useId();
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={entryStyles.label} nativeID={fieldId + "-label"}>
        {label}
      </Text>
      <TextInput
        ref={inputRef}
        accessibilityLabel={label}
        aria-labelledby={fieldId + "-label"}
        aria-invalid={!!error}
        aria-describedby={error ? fieldId + "-error" : undefined}
        value={value}
        onChangeText={onChange}
        maxLength={maxLength}
        multiline={multiline}
        keyboardType={keyboardType}
        secureTextEntry={secureTextEntry}
        autoCapitalize={keyboardType === "email-address" || secureTextEntry ? "none" : "sentences"}
        style={[
          entryStyles.input,
          multiline && { minHeight: 100, textAlignVertical: "top" },
          !!error && { borderColor: c.error },
        ]}
      />
      {!!error && (
        <Text
          nativeID={fieldId + "-error"}
          style={entryStyles.error}
          accessibilityLiveRegion="polite"
        >
          {error}
        </Text>
      )}
    </View>
  );
}
export function EntryNote({
  children,
  tint = c.lavender,
}: {
  children: React.ReactNode;
  tint?: string;
}) {
  return (
    <View style={[entryStyles.card, { backgroundColor: tint }]}>
      <Text style={entryStyles.text}>{children}</Text>
    </View>
  );
}
