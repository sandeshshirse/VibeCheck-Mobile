import { BrandMark, currentBrand, BrandSurface } from "./BrandUI";
import React from "react";
import { useIsFocused } from "@react-navigation/native";
import { View, Text, Image, ActivityIndicator } from "react-native";
import Svg, { Path, Circle, Text as SVGText } from "react-native-svg";
import { Frame } from "../../features/dna/screens/LabScreens";
import { Action, PrimaryAction } from "./Primitives";
import { EntryMascot, EntryScatter } from "./EntryArtwork";
import { TribeEntrance } from "./TribeArtwork";
import { EntryLink, entryStyles as s } from "./EntryUI";
import { useAdmin } from "../../features/admin-onboarding/state/Admin";
import { useOnboarding } from "../../features/onboarding/state/Onboarding";
import { colors as c, fonts as f } from "../theme/tokens";
import { useVP, Permission } from "../../features/vp-control/state/VP";
import { VPNav } from "./VPNav";
export function Crest({ size = 100 }: { size?: number }) {
  const { data } = useAdmin();
  return <BrandMark config={currentBrand(data)} size={size} />;
}
export function AdminHero({ title, body }: { title: string; body: string }) {
  return (
    <View style={[s.card, { backgroundColor: c.lavender }]}>
      <View style={s.row}>
        <TribeEntrance float>
          <EntryMascot size={104} glasses />
        </TribeEntrance>
        <View style={{ flex: 1, gap: 8 }}>
          <Text style={s.bold}>{title}</Text>
          <Text style={s.text}>{body}</Text>
        </View>
      </View>
    </View>
  );
}
export function GroupBrand() {
  const { data } = useAdmin();
  return <BrandSurface config={currentBrand(data)} compact />;
}
export function AdminFrame({
  navigation,
  title,
  children,
  action,
  onAction,
  portal = false,
  step,
  publicView = false,
  disabled = false,
  vpPermission,
  backendAuthorized = false,
}: {
  navigation: any;
  title: string;
  children: React.ReactNode;
  action?: string;
  onAction?: () => void;
  portal?: boolean;
  step?: number;
  publicView?: boolean;
  disabled?: boolean;
  vpPermission?: Permission;
  /** This route's access is checked by the server on every request. */
  backendAuthorized?: boolean;
}) {
  const focused = useIsFocused();
  const vp = useVP();
  const a = useAdmin(),
    e = useOnboarding();
  const denied = !backendAuthorized && (
    (!publicView && e.data.role !== "creator") ||
    (portal &&
      (!e.data.customCollege ||
        e.data.collegeId !== "created" ||
        !a.data.ready)));
  const permissionDenied = !!vpPermission && !vp.can(vpPermission);
  return (
    <Frame
      navigation={navigation}
      tone="admin"
      brand={publicView ? "VIBECHECK / YOUR CAMPUS" : "VIBECHECK / VP CONTROL"}
      title={denied ? "CREATOR ACCESS NEEDED" : title}
      keyboard
      footer={
        <View style={{ gap: 10 }}>
          {!denied && action && (
            <PrimaryAction
              tone="admin"
              label={action}
              onPress={onAction || (() => {})}
              disabled={
                disabled ||
                permissionDenied ||
                a.busy ||
                e.busy ||
                !a.loaded ||
                !e.ready
              }
            />
          )}{" "}
          {portal && !denied && <VPNav navigation={navigation} onboardingOnly={backendAuthorized} />}
          {step && (
            <View
              accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: 9, now: step }}
              accessibilityLabel={`Setup step ${step} of 9`}
              style={{ flexDirection: "row", gap: 7, justifyContent: "center" }}
            >
              {Array.from({ length: 9 }, (_, i) => (
                <View
                  key={i}
                  style={{
                    width: 9,
                    height: 9,
                    borderRadius: 9,
                    backgroundColor: i < step ? c.purple : c.line,
                  }}
                />
              ))}
            </View>
          )}
        </View>
      }
    >
      {denied ? (
        <>
          <Text style={s.text}>
            Choose the creator role and complete your community setup first.
          </Text>
          <EntryLink
            label={
              e.data.role === "creator"
                ? "Complete creator setup"
                : "Choose creator role"
            }
            onPress={() =>
              navigation.navigate(
                e.data.role === "creator" ? "AdminCreateGroup" : "EntryRole",
              )
            }
          />
        </>
      ) : permissionDenied ? (
        <Text style={s.text}>
          The creator has disabled this tool for your delegated VP preview.
          Return to Dashboard or ask for access.
        </Text>
      ) : !a.loaded ? (
        <ActivityIndicator color={c.purple} />
      ) : (
        children
      )}
      {!backendAuthorized && <Text style={s.small}>
        LOCAL UI PREVIEW · fictional activity · no external delivery
      </Text>}
      <Text accessibilityLiveRegion="polite" style={s.small}>
        {focused ? (a.busy ? "Saving…" : a.status) : ""}
      </Text>
      {focused && (a.error || e.error) && (
        <Text role="alert" style={s.error}>
          {a.error || e.error}
        </Text>
      )}
      <EntryScatter />
    </Frame>
  );
}
