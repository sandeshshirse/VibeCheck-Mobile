import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Animated,
  StyleSheet,
  Image,
  Platform,
  AppState,
} from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { chooseImage, imageSelectionError } from "../../../shared/browser/imagePicker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { colors as c, fonts as f } from "../../../shared/theme/tokens";
import { useLab } from "../../dna/state/LabState";
import { useOnboarding, EntryStage } from "../state/Onboarding";
import {
  colleges,
  vibeQuestions,
  founderQuestions,
  College,
} from "../data/onboarding";
import {
  EntryLogo,
  EntryMascot,
  EntryHero,
  EntrySticker,
  EntryScatter,
} from "../../../shared/components/EntryArtwork";
import {
  EntryFrame,
  EntryLink,
  EntryField,
  EntryNote,
  entryStyles as s,
} from "../../../shared/components/EntryUI";
import {
  Action,
  PrimaryAction,
  Sheet,
  MotionContext,
  Heading,
} from "../../../shared/components/Primitives";
import { Avatar, Icon } from "../../../shared/components/Artwork";
import { TribeEntrance } from "../../../shared/components/TribeArtwork";
import { PROFILE_KEY } from "../../../shared/hooks/useProfileSnapshot";
import { GroupBrand } from "../../../shared/components/AdminUI";
import { useAdmin } from "../../admin-onboarding/state/Admin";
import {
  AdminDashboardScreen,
  AdminCreateGroupScreen,
  AdminReviewScreen,
  AdminAccessScreen,
} from "../../admin-onboarding/screens/AdminScreens";
import { useFirebaseSession } from "../../../services/firebase/FirebaseSession";
import { listTrustedColleges, resubmitCollegeApplication, submitCollegeApplication } from "../../../services/firebase/onboardingService";
import type { TrustedCollege } from "../../../services/firebase/onboardingService";
import { useStudentSetup, saveStudentProfile, introCatalogue, saveIntroAnswer, completeIntro } from "../../../services/firebase/studentSetupService";
const sampleID = {
  realName: "Sandesh Shirse",
  phone: "9000000000",
  roll: "23CE056",
  branch: "Computer Engineering",
  email: "student@indiraicem.ac.in",
  photo: "sample",
};
function useEntryNav(n: any) {
  const e = useOnboarding();
  return {
    ...e,
    go: async (stage: EntryStage, patch: any = {}) => {
      if (await e.save({ ...patch, stage })) n.navigate(stage);
    },
  };
}
function Tags({ tags }: { tags: readonly string[] }) {
  return (
    <View style={[s.row, { flexWrap: "wrap" }]}>
      {tags.map((t) => (
        <View style={s.chip} key={t}>
          <Text style={s.chipText}>{t}</Text>
        </View>
      ))}
    </View>
  );
}
function IDPreview() {
  const { draft, college } = useOnboarding();
  return draft.photo && draft.photo !== "sample" ? (
    <Image
      accessibilityLabel="Selected college ID preview"
      source={{ uri: draft.photo }}
      resizeMode="contain"
      style={{
        width: "100%",
        height: 230,
        borderRadius: 14,
        backgroundColor: c.paper,
      }}
    />
  ) : (
    <View style={[s.card, { backgroundColor: c.white, padding: 18 }]}>
      <Text style={[s.bold, { textAlign: "center" }]}>
        {college.name.toUpperCase()}
      </Text>
      <View style={s.row}>
        <Avatar size={88} variant={0} />
        <View style={{ flex: 1, gap: 8 }}>
          <Text style={s.small}>SAMPLE STUDENT ID</Text>
          <Text style={s.bold}>Sandesh Shirse</Text>
          <Text style={s.small}>Roll: 23CE056</Text>
          <Text style={s.small}>Computer Engineering</Text>
        </View>
      </View>
      <View style={{ height: 28, flexDirection: "row", gap: 3 }}>
        {Array.from({ length: 46 }, (_, i) => (
          <View
            key={i}
            style={{
              width: i % 3 === 0 ? 4 : 2,
              height: 28,
              backgroundColor: c.ink,
            }}
          />
        ))}
      </View>
      <Text style={s.small}>
        Fictional sample · not a verification document
      </Text>
    </View>
  );
}
export function EntrySplashScreen({ navigation }: any) {
  const { ready, data } = useOnboarding(),
    { reduced } = useLab(),
    focused = useIsFocused(),
    inset = useSafeAreaInsets();
  const shapes = useRef(new Animated.Value(0)).current;
  const v = useRef(new Animated.Value(0)).current,
    cc = useRef(new Animated.Value(0)).current,
    copy = useRef(new Animated.Value(0)).current;
  const [appActive, setAppActive] = useState(
    AppState.currentState === "active",
  );
  useEffect(() => {
    const sub = AppState.addEventListener("change", (x) =>
      setAppActive(x === "active"),
    );
    return () => sub.remove();
  }, []);
  const finish = () =>
    navigation.replace(
      data.stage === "EntryHome" || data.stage === "Profile"
        ? "StudentTabs"
        : data.stage,
    );
  useEffect(() => {
    if (!ready || !focused || !appActive) return;
    [shapes, v, cc, copy].forEach((x) => x.setValue(reduced ? 1 : 0));
    let sequence: Animated.CompositeAnimation | undefined;
    if (!reduced) {
      sequence = Animated.sequence([
        Animated.timing(shapes, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(v, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.delay(150),
        Animated.timing(cc, {
          toValue: 1,
          duration: 600,
          useNativeDriver: true,
        }),
        Animated.delay(150),
        Animated.timing(copy, {
          toValue: 1,
          duration: 450,
          useNativeDriver: true,
        }),
      ]);
      sequence.start();
    }
    const timer = setTimeout(finish, reduced ? 500 : 3200);
    return () => {
      clearTimeout(timer);
      sequence?.stop();
    };
  }, [ready, reduced, focused, appActive]);
  return (
    <MotionContext.Provider value={reduced}>
      <View style={{ flex: 1, backgroundColor: c.mint, alignItems: "center" }}>
        <View
          style={{
            width: "100%",
            maxWidth: 480,
            flex: 1,
            backgroundColor: c.paper,
            padding: 24,
            paddingTop: Math.max(24, inset.top),
          }}
        >
          <Animated.View
            style={{
              opacity: shapes,
              transform: [
                {
                  translateY: shapes.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-15, 0],
                  }),
                },
              ],
            }}
          >
            <EntryScatter />
          </Animated.View>
          <View
            style={{ flex: 1, justifyContent: "center", alignItems: "center" }}
          >
            <View style={{ width: 290, height: 188 }}>
              <Animated.View
                style={{
                  position: "absolute",
                  opacity: v,
                  transform: [
                    {
                      translateX: v.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-80, 0],
                      }),
                    },
                  ],
                }}
              >
                <EntryLogo part="v" size={290} />
              </Animated.View>
              <Animated.View
                style={{
                  position: "absolute",
                  opacity: cc,
                  transform: [
                    {
                      translateX: cc.interpolate({
                        inputRange: [0, 1],
                        outputRange: [80, 0],
                      }),
                    },
                  ],
                }}
              >
                <EntryLogo part="c" size={290} />
              </Animated.View>
            </View>
            <Animated.View
              style={{ opacity: copy, gap: 12, alignItems: "center" }}
            >
              <Text
                accessibilityRole="header"
                style={{ fontFamily: f.bold, fontSize: 36, color: c.ink }}
              >
                VibeCheck
              </Text>
              <View
                style={{
                  padding: 10,
                  backgroundColor: c.yellow,
                  borderBottomWidth: 4,
                  borderColor: c.ink,
                }}
              >
                <Text
                  style={{ fontFamily: f.bold, letterSpacing: 3, color: c.ink }}
                >
                  FIND YOUR VIBE
                </Text>
              </View>
            </Animated.View>
          </View>
          <Text
            accessibilityLiveRegion="polite"
            style={[s.small, { textAlign: "center" }]}
          >
            Establishing vibe…
          </Text>
          <Animated.View
            style={{
              opacity: shapes,
              transform: [
                {
                  translateY: shapes.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-15, 0],
                  }),
                },
              ],
            }}
          >
            <EntryScatter />
          </Animated.View>
          <EntryLink
            label="Skip splash animation"
            onPress={finish}
            disabled={!ready}
          />
        </View>
      </View>
    </MotionContext.Provider>
  );
}
export function EntryWelcomeScreen({ navigation }: any) {
  const { go, save } = useEntryNav(navigation);
  const { ready } = useOnboarding();
  return (
    <EntryFrame
      navigation={navigation}
      title="HEY YOU! WELCOME TO VIBECHECK"
      subtitle="Your people are out there. Let’s find them."
      action="Next"
      onAction={() => go("EntryIntro")}
    >
      <EntryHero />
      <EntryNote>
        This is your tribe. Find your people. Match your vibe. Let the chaos
        begin.
      </EntryNote>
      <EntryLink
        label="Explore existing UI"
        disabled={!ready}
        onPress={async () => {
          if (await save({ stage: "Profile" }))
            navigation.reset({ index: 0, routes: [{ name: "StudentTabs" }] });
        }}
      />
      <Text style={s.small}>
        UI preview · all communities and authentication examples are local.
      </Text>
    </EntryFrame>
  );
}
export function EntryIntroScreen({ navigation }: any) {
  const { go } = useEntryNav(navigation);
  return (
    <EntryFrame
      navigation={navigation}
      title="TIRED OF FAKE CONNECTIONS?"
      subtitle="More than a ‘hey’. More than another group chat."
      action="Let’s go!"
      onAction={() => go("EntryIcebreakers")}
    >
      <View style={s.card}>
        {[
          ["Boring conversations", "chat"],
          ["Performing a personality", "profile"],
          ["Never finding your people", "heart"],
        ].map(([t, i]) => (
          <View key={t} style={[s.row, { paddingVertical: 12 }]}>
            <Icon name={i as any} />
            <Text style={[s.bold, { flex: 1 }]}>{t}</Text>
            <Icon name="close" color={c.error} />
          </View>
        ))}
      </View>
      <EntryHero kind="team" />
      <EntryNote tint={c.yellow}>
        Real people. Shared interests. A college community that feels like
        yours.
      </EntryNote>
    </EntryFrame>
  );
}
export function EntryIcebreakersScreen({ navigation }: any) {
  const { go } = useEntryNav(navigation);
  const [q, setQ] = useState(0),
    [choice, setChoice] = useState<number | null>(null);
  return (
    <EntryFrame
      navigation={navigation}
      title="A QUICK VIBE CHECK"
      subtitle="From the creator · just for fun, never scored."
      action={q === 1 ? "Choose my role" : "Next icebreaker"}
      disabled={choice === null}
      onAction={() => {
        if (q === 0) {
          setQ(1);
          setChoice(null);
        } else go("EntryRole");
      }}
    >
      <EntryHero kind="mascot" />
      <Heading aside={`${q + 1} / 2`}>{founderQuestions[q].title}</Heading>
      {founderQuestions[q].options.map((t, i) => (
        <Action
          label={t}
          key={t}
          selected={choice === i}
          onPress={() => setChoice(i)}
          style={[
            s.link,
            { backgroundColor: choice === i ? c.yellow : c.paper },
          ]}
        >
          <Text style={s.bold}>{t}</Text>
        </Action>
      ))}
      {choice !== null && (
        <EntryNote>Okay, that’s a vibe. You’ll fit right in.</EntryNote>
      )}
    </EntryFrame>
  );
}
export function EntryRoleScreen({ navigation }: any) {
  const { go } = useEntryNav(navigation);
  return (
    <EntryFrame
      navigation={navigation}
      title="WHO ARE YOU?"
      subtitle="Choose your vibe"
    >
      <Action
        label="I’m a student"
        onPress={() => go("EntrySignIn", { role: "student" })}
        style={[s.card, { backgroundColor: c.yellow }]}
      >
        <View style={s.row}>
          <EntryMascot size={120} color={c.mint} />
          <View style={{ flex: 1, gap: 10 }}>
            <Text style={{ fontFamily: f.display, fontSize: 27, color: c.ink }}>
              I’M A STUDENT
            </Text>
            <Text style={s.text}>
              Join your college. Find your tribe. Match your vibe.
            </Text>
            <Icon name="arrow" />
          </View>
        </View>
      </Action>
      <Action
        label="I’m a group creator"
        onPress={() => go("AdminWelcome", { role: "creator" })}
        style={[s.card, { backgroundColor: c.lavender }]}
      >
        <View style={s.row}>
          <EntryMascot size={120} glasses />
          <View style={{ flex: 1, gap: 10 }}>
            <Text style={{ fontFamily: f.display, fontSize: 27, color: c.ink }}>
              I’M AN ADMIN
            </Text>
            <Text style={s.text}>
              Create a college group. Its creator becomes the group admin.
            </Text>
            <Icon name="arrow" />
          </View>
        </View>
      </Action>
      <EntryNote>
        Selecting this role does not make you admin of an existing group.
      </EntryNote>
    </EntryFrame>
  );
}
export function EntrySignInScreen({ navigation }: any) {
  const { go, data } = useEntryNav(navigation);
  const auth = useFirebaseSession();
  const connected = auth.mode !== "preview";
  const [google, setGoogle] = useState(false);
  const [testEmail, setTestEmail] = useState("");
  const [testPassword, setTestPassword] = useState("");
  return (
    <EntryFrame
      navigation={navigation}
      title="LET’S GET YOU IN"
      subtitle={
        data.role === "creator"
          ? "First, your creator account."
          : "Sign in to begin your college journey."
      }
    >
      <View style={{ alignItems: "center", paddingVertical: 30 }}>
        <EntryLogo size={190} />
      </View>
      <EntryLink
        label={connected && auth.busy ? "Connecting to Google…" : "Sign in with Google"}
        tint={c.white}
        disabled={connected && (auth.busy || auth.mode === "error")}
        onPress={() => {
          if (!connected) return setGoogle(true);
          auth.clearError();
          auth.signInGoogle().catch(() => undefined);
        }}
      />
      {connected && auth.error ? <Text accessibilityRole="alert" style={s.error}>{auth.error}</Text> : null}
      {connected && <EntryNote>{auth.mode === "emulator" ? (auth.busy ? "Signing in to the local Auth emulator…" : "Synthetic emulator authentication and college membership approval are checked separately.") : auth.busy ? "Connecting to Google…" : "Google authenticates your account. College membership and approval are checked separately."}</EntryNote>}
      {auth.mode === "development" && <EntryNote tint={c.yellow}>Cloud onboarding is unavailable in this build until the reviewed Functions are deployed and college email verification is configured. It will not switch to preview approvals.</EntryNote>}
      {auth.mode === "emulator" && <View style={[s.card, { backgroundColor: c.lavender }]}>
        <Text style={s.bold}>LOCAL EMULATOR TEST ACCOUNTS</Text>
        <EntryNote>Use only synthetic accounts created by the local emulator seed script. This sign-in is disabled outside emulator mode.</EntryNote>
        <EntryField label="Test account email" value={testEmail} onChange={setTestEmail} keyboardType="email-address" />
        <EntryField label="Test account password" value={testPassword} onChange={setTestPassword} secureTextEntry />
        <EntryLink label={auth.busy ? "Signing in…" : "Sign in to local emulator"} tint={c.yellow} disabled={auth.busy || !testEmail.trim() || !testPassword} onPress={() => auth.signInEmulatorPassword(testEmail, testPassword).catch(() => undefined)} />
      </View>}
      <Text style={[s.small, { textAlign: "center", marginVertical: 15 }]}>
        {connected ? (auth.mode === "emulator" ? "SYNTHETIC TEST ACCOUNT REQUIRED" : "GOOGLE ACCOUNT REQUIRED") : "OR"}
      </Text>
      {!connected && <EntryLink
        label="Sign in with Email"
        onPress={() =>
          navigation.navigate("EntryAlternative", { method: "email" })
        }
      />}
      {!connected && <EntryLink
        label="Sign in with Phone"
        onPress={() =>
          navigation.navigate("EntryAlternative", { method: "phone" })
        }
      />}
      {!connected && <EntryNote>
        No account is created in this UI preview. Use sample details to explore
        the flow.
      </EntryNote>}
      <EntryLink
        label="Terms & privacy preview"
        onPress={() => navigation.navigate("EntryPolicies")}
      />
      <EntryLink
        label="Sign-in help"
        onPress={() => navigation.navigate("EntryHelp")}
      />
      {!connected && <Sheet
        title="Google authentication preview"
        visible={google}
        onClose={() => setGoogle(false)}
      >
        <EntryNote>
          Google OAuth is not connected yet. This continues with a fictional
          account and does not access your Google account.
        </EntryNote>
        <EntryLink
          label="Continue with sample Google account"
          tint={c.yellow}
          onPress={() => {
            setGoogle(false);
            go("EntryEmail");
          }}
        />
        <EntryLink
          label="Cancel Google preview"
          onPress={() => setGoogle(false)}
        />
      </Sheet>}
    </EntryFrame>
  );
}
export function EntryAlternativeScreen({ navigation, route }: any) {
  const { go } = useEntryNav(navigation);
  const phone = route.params?.method === "phone";
  const [value, setValue] = useState(""),
    [error, setError] = useState("");
  const ref = useRef<TextInput>(null);
  return (
    <EntryFrame
      navigation={navigation}
      title={phone ? "PHONE SIGN-IN" : "EMAIL SIGN-IN"}
      subtitle="Alternative sign-in screen · preview only"
      action="Continue sign-in preview"
      onAction={() => {
        if (
          phone
            ? !/^\+?[0-9]{10,15}$/.test(value.replace(/\s/g, ""))
            : !/^\S+@\S+\.\S+$/.test(value)
        ) {
          setError(
            phone
              ? "Enter 10–15 digits, optionally starting with +."
              : "Enter an email such as student@example.com.",
          );
          ref.current?.focus();
          return;
        }
        go("EntryEmail");
      }}
    >
      <EntryHero kind={phone ? "id" : "mail"} />
      <EntryField
        label={phone ? "Phone for sign-in" : "Email for sign-in"}
        value={value}
        onChange={setValue}
        keyboardType={phone ? "phone-pad" : "email-address"}
        error={error}
        inputRef={ref}
      />
      <EntryNote>
        This page demonstrates input validation. No code is sent and no password
        is collected.
      </EntryNote>
      <EntryLink
        label="Use sample sign-in details"
        onPress={() => setValue(phone ? "9000000000" : "student@example.com")}
      />
    </EntryFrame>
  );
}
export function EntryEmailScreen({ navigation }: any) {
  const { draft, setDraft, go, data } = useEntryNav(navigation);
  const [code, setCode] = useState(""),
    [sent, setSent] = useState(false),
    [error, setError] = useState(""),
    [remaining, setRemaining] = useState(0);
  const emailRef = useRef<TextInput>(null),
    codeRef = useRef<TextInput>(null);
  useEffect(() => {
    if (!remaining) return;
    const t = setTimeout(() => setRemaining((x) => Math.max(0, x - 1)), 1000);
    return () => clearTimeout(t);
  }, [remaining]);
  const send = () => {
    if (!/^\S+@\S+\.\S+$/.test(draft.email)) {
      setError("Enter your college-issued email address.");
      emailRef.current?.focus();
      return;
    }
    setSent(true);
    setError("");
    setRemaining(60);
  };
  return (
    <EntryFrame
      navigation={navigation}
      title="VERIFY YOUR COLLEGE EMAIL"
      subtitle="Your college ID and email will both be checked."
      action={sent ? "Verify sample code" : "Get verification code"}
      onAction={() => {
        if (!sent) {
          send();
          return;
        }
        if (code !== "246810") {
          setError("Wrong sample code. Use 246810 to continue.");
          codeRef.current?.focus();
          return;
        }
        go(data.role === "creator" ? "AdminIdentity" : "EntryColleges", {
          verified: true,
        });
      }}
    >
      <EntryHero kind="mail" />
      <EntryField
        label="College email"
        value={draft.email}
        onChange={(v) => {
          setDraft((x) => ({ ...x, email: v }));
          setSent(false);
          setCode("");
          setError("");
        }}
        keyboardType="email-address"
        error={!sent ? error : ""}
        inputRef={emailRef}
      />
      <EntryLink
        label="Use sample college email"
        onPress={() => {
          setDraft((x) => ({ ...x, email: sampleID.email }));
          setSent(false);
        }}
      />
      {sent && (
        <>
          <EntryNote tint={c.yellow}>
            Preview code: 246810. No email was sent. Production must check the
            selected college’s authorised email domain.
          </EntryNote>
          <EntryField
            label="Six-digit verification code"
            value={code}
            onChange={setCode}
            keyboardType="number-pad"
            maxLength={6}
            error={error}
            inputRef={codeRef}
          />
          <EntryLink
            label={
              remaining
                ? `Resend available in ${remaining}s`
                : "Resend sample code"
            }
            disabled={remaining > 0}
            onPress={send}
          />
        </>
      )}
      <Text style={s.small}>
        Email and code stay in this session only. Completing this sample step is
        not real identity verification.
      </Text>
    </EntryFrame>
  );
}
export function EntryCollegesScreen({ navigation }: any) {
  const { go, data, save, error: onboardingError } = useEntryNav(navigation);
  const auth = useFirebaseSession();
  const [query, setQuery] = useState(""),
    [filter, setFilter] = useState(false);
  const [trusted, setTrusted] = useState<TrustedCollege[]>([]);
  const [directoryLoading, setDirectoryLoading] = useState(false);
  const [directoryError, setDirectoryError] = useState("");
  const ref = useRef<TextInput>(null);
  useEffect(() => {
    if (auth.mode !== "emulator") return;
    let active = true;
    setDirectoryLoading(true);
    setDirectoryError("");
    listTrustedColleges().then((items) => { if (active) setTrusted(items); })
      .catch((error) => { if (active) setDirectoryError(error instanceof Error ? error.message : "Could not load the trusted directory."); })
      .finally(() => { if (active) setDirectoryLoading(false); });
    return () => { active = false; };
  }, [auth.mode, auth.session?.uid]);
  const found = [
    ...colleges,
    ...(data.customCollege ? [data.customCollege] : []),
  ].filter(
    (x) =>
      (!filter || x.city === "Pune") &&
      (x.name + " " + x.label + " " + x.city)
        .toLowerCase()
        .includes(query.toLowerCase().trim()),
  );
  if (auth.mode !== "preview") {
    if (auth.mode === "development") return <EntryFrame navigation={navigation} title="COLLEGE ONBOARDING UNAVAILABLE" subtitle="Cloud service is not deployed">
      <EntryNote tint={c.yellow}>This development build cannot submit applications until the reviewed college Functions and college email verification service are deployed. No sample or preview approval will be used.</EntryNote>
      {auth.session?.email ? <EntryNote>Signed in as {auth.session.email}</EntryNote> : null}
      <EntryLink label="Retry membership" disabled={auth.busy || !auth.selectedCollegeId} onPress={() => auth.retryMembership()} />
      <EntryLink label="Sign out" disabled={auth.busy} onPress={() => auth.signOut().catch(() => undefined)} />
    </EntryFrame>;
    const connectedColleges = trusted.filter((x) =>
      (x.name + " " + x.label + " " + x.city).toLowerCase().includes(query.toLowerCase().trim()),
    );
    return (
      <EntryFrame navigation={navigation} title="CHOOSE YOUR COLLEGE" subtitle="Trusted local directory · applications are reviewed by a college VP.">
        <EntryNote tint={c.paper}>
          Signed in as {auth.session?.email || auth.session?.displayName || "your account"}. {auth.mode === "emulator" ? "This is a synthetic local Auth session; college verification and membership approval are separate." : "Google sign-in confirms this account; college verification and membership approval are separate."}
        </EntryNote>
        <EntryNote tint={c.yellow}>Local Auth/Firestore/Functions emulators · synthetic application details only · ID images are not uploaded.</EntryNote>
        <EntryField label="Search colleges" value={query} onChange={setQuery} inputRef={ref} />
        {directoryLoading ? <EntryNote>Loading trusted college directory…</EntryNote> : null}
        {directoryError ? <Text accessibilityRole="alert" style={s.error}>{directoryError}</Text> : null}
        {directoryError ? <EntryLink label={directoryLoading ? "Retrying…" : "Retry directory"} disabled={directoryLoading} onPress={() => { setTrusted([]); setDirectoryError(""); setDirectoryLoading(true); listTrustedColleges().then(setTrusted).catch((e) => setDirectoryError(e instanceof Error ? e.message : "Directory unavailable.")).finally(() => setDirectoryLoading(false)); }} /> : null}
        {connectedColleges.map((g, i) => (
          <TribeEntrance key={g.id} index={i}>
            <Action label={`Apply to ${g.label}`} onPress={async () => {
              const campus: College = { id: g.id, name: g.name, city: g.city, label: g.label, members: 0, domain: g.emailDomain, description: `Trusted directory entry for ${g.name}.` };
              const existing = await auth.selectCollege(g.id);
              if (existing !== "missing") return;
              const saved = await save({ collegeId: g.id, customCollege: campus, approval: "none" });
              if (saved) navigation.navigate("EntryID");
            }} disabled={auth.busy || directoryLoading} style={s.card}>
              <View style={s.row}>
                <EntrySticker kind="college" size={58} />
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={s.bold}>{g.name}</Text>
                  <Text style={s.small}>{g.city} · trusted local directory</Text>
                  <Text style={s.small}>College email domain: {g.emailDomain}</Text>
                </View>
                <Icon name="arrow" />
              </View>
            </Action>
          </TribeEntrance>
        ))}
        {!directoryLoading && !directoryError && !connectedColleges.length && <EntryNote>No trusted college matches that search. Ask an operator to configure the directory.</EntryNote>}
        {auth.error ? <Text accessibilityRole="alert" style={s.error}>{auth.error}</Text> : null}
        {onboardingError ? <Text accessibilityRole="alert" style={s.error}>{onboardingError}</Text> : null}
        {auth.error && auth.selectedCollegeId ? <EntryLink label={auth.busy ? "Retrying membership check…" : "Retry membership check"} disabled={auth.busy} onPress={() => auth.retryMembership()} /> : null}
        <EntryLink label="Sign out" disabled={auth.busy} onPress={() => auth.signOut().catch(() => undefined)} />
      </EntryFrame>
    );
  }
  return (
    <EntryFrame
      navigation={navigation}
      title="BROWSE COLLEGE GROUPS"
      subtitle="Choose your college community. Topic Tribes come later."
    >
      <EntryField
        label="Search college groups"
        value={query}
        onChange={setQuery}
        inputRef={ref}
      />
      {query && (
        <EntryLink
          label="Clear college search"
          onPress={() => {
            setQuery("");
            ref.current?.focus();
          }}
        />
      )}
      <EntryLink
        label={filter ? "Show all sample cities" : "Filter: Pune"}
        onPress={() => setFilter(!filter)}
        tint={filter ? c.yellow : c.paper}
      />
      <Heading>Sample college groups</Heading>
      {found.map((g, i) => (
        <TribeEntrance key={g.id} index={i}>
          <Action
            label={`View ${g.label}`}
            onPress={() => go("EntryGroup", { collegeId: g.id })}
            style={s.card}
          >
            <View style={s.row}>
              <EntrySticker kind="college" size={58} />
              <View style={{ flex: 1, gap: 5 }}>
                <Text style={s.bold}>{g.name}</Text>
                <Text style={s.small}>
                  {g.city} · {g.members} sample members
                </Text>
                <Text style={s.small}>ID review required</Text>
              </View>
              <Icon name="arrow" />
            </View>
          </Action>
        </TribeEntrance>
      ))}
      {!found.length && (
        <EntryNote>
          No sample college matches this search. Clear the search to browse
          again.
        </EntryNote>
      )}
      <EntryLink
        label="Can’t find my college"
        onPress={() => navigation.navigate("EntryMissingCollege")}
      />
    </EntryFrame>
  );
}
export function EntryGroupScreen({ navigation }: any) {
  const { go, college } = useEntryNav(navigation);
  const admin = useAdmin();
  return (
    <EntryFrame
      navigation={navigation}
      title="GROUP DETAILS"
      subtitle={college.city}
      action="Join this college group"
      onAction={() => go("EntryID")}
    >
      <EntryHero kind="college" />
      {college.id === "created" && admin.data.name ? (
        <GroupBrand />
      ) : (
        <EntryNote tint={c.yellow}>{college.name}</EntryNote>
      )}
      <View style={s.card}>
        <Text style={s.text}>{college.description}</Text>
        <Text style={s.small}>{college.members} fictional sample members</Text>
        <Text style={s.text}>✓ College email verification</Text>
        <Text style={s.text}>✓ College ID review by the group creator</Text>
        <Text style={s.text}>✓ Verified members only in the final app</Text>
      </View>
      <EntryNote>
        Your college group is your campus community. Travel, Study and other
        topic Tribes are inside it.
      </EntryNote>
      <Heading>Recent activity · example</Heading>
      <Text style={s.text}>
        Welcome week plans are taking shape. Bring your ideas.
      </Text>
    </EntryFrame>
  );
}
export function EntryIDScreen({ navigation }: any) {
  const { draft, setDraft, go } = useEntryNav(navigation);
  const auth = useFirebaseSession();
  const [error, setError] = useState(""),
    [picking, setPicking] = useState(false);
  const picker = async (camera: boolean) => {
    if (picking) return;
    setPicking(true);
    setError("");
    try {
      if (camera && Platform.OS === "web") {
        setError(
          "Use Choose ID image in this browser. Native camera capture is available on Android and iOS.",
        );
        return;
      }
      if (camera) {
        const p = await ImagePicker.requestCameraPermissionsAsync();
        if (!p.granted) {
          setError(
            "Camera access is off. Choose an image instead, or enable the camera in device settings.",
          );
          return;
        }
      }
      const r = await (camera
        ? ImagePicker.launchCameraAsync({
            mediaTypes: ["images"],
            quality: 0.65,
          })
        : chooseImage({
            mediaTypes: ["images"],
            quality: 0.65,
          }));
      if (r.canceled) return;
      const a = r.assets[0];
      if (!a || (a.fileSize && a.fileSize > 5 * 1024 * 1024)) {
        setError("Choose an image smaller than 5 MB.");
        return;
      }
      if (
        a.mimeType &&
        ![
          "image/jpeg",
          "image/png",
          "image/webp",
          "image/heic",
          "image/heif",
        ].includes(a.mimeType)
      ) {
        setError("Choose a JPEG, PNG, WebP or HEIC image.");
        return;
      }
      setDraft((x) => ({ ...x, photo: a.uri }));
    } catch (error) {
      setError(
        imageSelectionError(error, "Could not open the image picker. Try choosing a sample ID instead."),
      );
    } finally {
      setPicking(false);
    }
  };
  return (
    <EntryFrame
      navigation={navigation}
      title="VERIFY YOUR ID"
      subtitle={auth.mode === "emulator" ? "Synthetic ID fixture for local testing only." : "A clear photo of the front of your college ID."}
      action="Review ID & details"
      disabled={auth.mode === "development" || (!draft.photo && auth.mode !== "emulator") || picking}
      onAction={() => go("EntryConfirm")}
    >
      {auth.mode === "development" ? <EntryNote tint={c.yellow}>Cloud college onboarding is unavailable until the Functions service and college email verification are configured. No preview approval fallback is available.</EntryNote> : null}
      {auth.mode === "emulator" ? <EntryNote tint={c.lavender}>No ID capture or upload occurs in emulator mode. The backend stores only the synthetic text fields required by the local test.</EntryNote> : null}
      {auth.mode !== "emulator" ? <View style={[s.card, { backgroundColor: c.ink, padding: 12 }]}>
        {draft.photo ? (
          <IDPreview />
        ) : (
          <View
            style={{
              height: 240,
              alignItems: "center",
              justifyContent: "center",
              borderWidth: 2,
              borderColor: c.yellow,
              borderRadius: 15,
            }}
          >
            <EntrySticker kind="id" size={140} />
            <Text
              style={{ fontFamily: f.medium, color: c.white, marginTop: 12 }}
            >
              Keep all four corners visible
            </Text>
          </View>
        )}
      </View> : null}
      {auth.mode !== "emulator" ? <View style={s.row}>
        <View style={{ flex: 1 }}>
          <EntryLink
            label="Take ID photo"
            disabled={picking}
            onPress={() => picker(true)}
            tint={c.yellow}
          />
        </View>
        <View style={{ flex: 1 }}>
          <EntryLink
            label="Choose ID image"
            disabled={picking}
            onPress={() => picker(false)}
          />
        </View>
      </View> : null}
      {auth.mode === "preview" ? <EntryLink
        label="Use fictional sample ID"
        onPress={() => setDraft((x) => ({ ...x, ...sampleID }))}
      /> : null}
      {auth.mode === "emulator" ? <EntryLink label="Use fictional synthetic ID fixture" tint={c.yellow} onPress={() => setDraft((x) => ({ ...x, photo: "synthetic-emulator-fixture" }))} /> : null}
      {auth.mode !== "emulator" && draft.photo && (
        <EntryLink
          label="Remove ID image"
          onPress={() => setDraft((x) => ({ ...x, photo: "" }))}
        />
      )}
      <EntryNote>
        Please use the sample ID for testing. Selected images stay in memory,
        are never uploaded, and are cleared when this session ends.
      </EntryNote>
      {error && (
        <Text role="alert" style={s.error}>
          {error}
        </Text>
      )}
    </EntryFrame>
  );
}
export function EntryConfirmScreen({ navigation }: any) {
  const { draft, setDraft, go, data } = useEntryNav(navigation);
  const auth = useFirebaseSession();
  const [errors, setErrors] = useState<Record<string, string>>({}),
    [consent, setConsent] = useState(false),
    [submitting, setSubmitting] = useState(false);
  const submissionLock = useRef(false);
  const refs = [
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
    useRef<TextInput>(null),
  ];
  const fields = [
    ["realName", "Full legal name", 40],
    ["phone", "Phone number", 16],
    ["roll", "Roll / student number", 30],
    ["branch", "Branch / course", 60],
  ] as const;
  const submit = async () => {
    if (submissionLock.current) return;
    const e: Record<string, string> = {};
    fields.forEach(([k, label]) => {
      if (!draft[k].trim()) e[k] = `Enter your ${label.toLowerCase()}.`;
    });
    if (
      draft.phone &&
      !/^\+?[0-9]{10,15}$/.test(draft.phone.replace(/\s/g, ""))
    )
      e.phone = "Enter 10–15 digits, optionally starting with +.";
    if (auth.mode === "development") e.service = "Cloud onboarding is unavailable in this development build.";
    if (auth.mode !== "emulator" && !draft.photo)
      e.photo = "Choose or recapture your ID before submitting.";
    if (!consent)
      e.consent = "Confirm that you want to share this information for review.";
    setErrors(e);
    const first = fields.findIndex(([k]) => e[k]);
    if (first >= 0) refs[first].current?.focus();
    if (Object.keys(e).length) { setErrors(e); return; }
    if (auth.mode === "emulator") {
      submissionLock.current = true;
      setSubmitting(true);
      try {
        const input = { collegeId: data.collegeId, originalName: draft.realName.trim(), phone: draft.phone.trim(), studentNumber: draft.roll.trim(), course: draft.branch.trim() };
        if (auth.phase === "rejected") await resubmitCollegeApplication(input);
        else await submitCollegeApplication(input);
        const nextState = await auth.selectCollege(data.collegeId);
        if (!["pending", "rejected", "approved"].includes(nextState)) throw new Error("The application was saved, but membership status could not be refreshed. Use Retry membership; do not submit again.");
      } catch (error) {
        setErrors((old) => ({ ...old, submit: error instanceof Error ? error.message : "Application submission failed. Retry." }));
      } finally { submissionLock.current = false; setSubmitting(false); }
      return;
    }
    await go("EntryPending", { approval: "pending", reason: "" });
  };
  return (
    <EntryFrame
      navigation={navigation}
      title="CONFIRM YOUR ID"
      subtitle="Review your photo and details before requesting entry."
      action={auth.mode === "emulator" ? (auth.phase === "rejected" ? "Resubmit application" : "Submit college application") : "Confirm & submit preview request"}
      disabled={submitting || auth.busy || auth.mode === "development"}
      onAction={submit}
    >
      {auth.mode === "emulator" ? <EntryNote tint={c.lavender}>Synthetic ID fixture only. No photo or ID document is sent to the backend.</EntryNote> : draft.photo ? (
        <IDPreview />
      ) : (
        <EntryNote tint={c.yellow}>
          Your ID image was cleared after reopening. Add it again before
          submitting.
        </EntryNote>
      )}
      {auth.mode !== "emulator" ? <EntryLink
        label="Retake or replace ID"
        onPress={() => navigation.navigate("EntryID")}
      /> : null}
      {fields.map(([k, label, max], i) => (
        <EntryField
          key={k}
          label={label}
          value={draft[k]}
          onChange={(v) => {
            setDraft((x) => ({ ...x, [k]: v }));
            setErrors((x) => ({ ...x, [k]: "" }));
          }}
          maxLength={max}
          keyboardType={k === "phone" ? "phone-pad" : "default"}
          error={errors[k]}
          inputRef={refs[i]}
        />
      ))}
      <Text style={s.small}>
        Verified identity is separate from your public username/avatar. The
        group admin would review your ID and these details in the connected app.
      </Text>
      <Action
        label="Allow admin review of these details"
        selected={consent}
        onPress={() => {
          setConsent(!consent);
          setErrors((x) => ({ ...x, consent: "" }));
        }}
        style={[s.link, { backgroundColor: consent ? c.mint : c.paper }]}
      >
        <Text style={s.buttonText}>
          {consent ? "✓ " : ""}Allow admin review of these details
        </Text>
      </Action>
      {(errors.photo || errors.consent) && (
        <Text role="alert" style={s.error}>
          {errors.photo || errors.consent}
        </Text>
      )}
      {errors.submit ? <Text accessibilityRole="alert" style={s.error}>{errors.submit}</Text> : null}
      {auth.mode === "emulator" ? <Text style={s.small}>Application data is private to the backend. College email proof must be seeded by the local trusted test setup and is not inferred from Google sign-in.</Text> : <Text style={s.small}>
        Preview request saves only its status and group choice. Your ID image,
        phone and email are not saved or sent.
      </Text>}
    </EntryFrame>
  );
}
export function EntryPendingScreen({ navigation }: any) {
  const { go, college, draft } = useEntryNav(navigation);
  const auth = useFirebaseSession();
  const [outcome, setOutcome] = useState(false);
  if (auth.mode !== "preview") {
    const campus = colleges.find((x) => x.id === auth.membership?.collegeId);
    return (
      <EntryFrame navigation={navigation} title="PENDING APPROVAL" subtitle={campus?.name || auth.membership?.collegeId || "Your college"}>
        <EntryHero kind="hourglass" title="Your request is awaiting review" body="This status comes from your college membership record." />
        <EntryNote>Google sign-in confirms your account only. College membership remains pending until an authorized reviewer changes its server-issued status.</EntryNote>
        {auth.mode === "emulator" ? <EntryNote tint={c.lavender}>This application is stored by the local backend. Keep the emulator running to receive server membership updates.</EntryNote> : null}
        {auth.error ? <Text accessibilityRole="alert" style={s.error}>{auth.error}</Text> : null}
        <EntryLink label={auth.busy ? "Refreshing…" : "Refresh membership"} disabled={auth.busy || !auth.selectedCollegeId} onPress={() => auth.retryMembership()} />
        <EntryLink label="Sign out" disabled={auth.busy} onPress={() => auth.signOut().catch(() => undefined)} />
      </EntryFrame>
    );
  }
  return (
    <EntryFrame
      navigation={navigation}
      title="PENDING APPROVAL"
      subtitle={college.name}
    >
      <EntryHero
        kind="hourglass"
        title="We’ve received your preview request"
        body="In the connected app, your group admin reviews your ID before you can enter."
      />
      <EntryNote>
        WHAT HAPPENS NEXT?{"\n"}• Admin reviews your details.{"\n"}• You receive
        an approval or rejection update.{"\n"}• If approved, create your public
        profile.
      </EntryNote>
      <Text style={s.small}>
        Sample status only. No request has been delivered to an admin. Reopening
        resumes this waiting screen.
      </Text>
      <EntryLink
        label="Preview approval outcome"
        tint={c.yellow}
        onPress={() => setOutcome(true)}
      />
      <EntryLink
        label="Edit verification details"
        onPress={() => go("EntryConfirm", { approval: "none" })}
      />
      <EntryLink
        label="Approval help"
        onPress={() => navigation.navigate("EntryHelp")}
      />
      <Sheet
        title="Local VP review preview"
        visible={outcome}
        onClose={() => setOutcome(false)}
      >
        <EntryNote>
          Local preview only. This shows the sample application details from this session; the ID is never uploaded or saved. No VP account is authenticated and these choices do not create Firebase membership.
        </EntryNote>
        <View style={[s.card, { backgroundColor: c.paper }]}>
          <Text style={s.bold}>{draft.realName || "Sample student"}</Text>
          <Text style={s.small}>{college.name} · {draft.roll || "sample ID"}</Text>
          {draft.branch ? <Text style={s.small}>{draft.branch}</Text> : null}
          {draft.email ? <Text style={s.small}>{draft.email}</Text> : null}
          {draft.phone ? <Text style={s.small}>Phone: {draft.phone}</Text> : null}
        </View>
        {draft.photo ? <IDPreview /> : <EntryNote tint={c.yellow}>The private ID image was cleared. Reopen the local preview application to review its sample ID.</EntryNote>}
        <EntryLink
          label="Approve local preview request"
          tint={c.mint}
          onPress={() => {
            setOutcome(false);
            go("EntryApproved", { approval: "approved", reviewDecision: "approved", reviewReason: "" });
          }}
        />
        <EntryLink
          label="Reject local preview request"
          onPress={() => {
            setOutcome(false);
            go("EntryRejected", {
              approval: "rejected",
              reviewDecision: "rejected",
              reviewReason: "The sample ID needs a clearer front-side image.",
              reason: "The sample ID needs a clearer front-side image.",
            });
          }}
        />
      </Sheet>
    </EntryFrame>
  );
}
export function EntryRejectedScreen({ navigation }: any) {
  const { go, data } = useEntryNav(navigation);
  const auth = useFirebaseSession();
  if (auth.mode !== "preview") {
    const campus = colleges.find((x) => x.id === auth.membership?.collegeId);
    return (
      <EntryFrame navigation={navigation} title="MEMBERSHIP NOT APPROVED" subtitle={campus?.name || auth.membership?.collegeId || "Your college"}>
        <EntryHero kind="id" />
        <EntryNote tint={c.yellow}>{auth.mode === "emulator" ? "Your college membership record is marked rejected. Correct your synthetic test application and resubmit; an authorized reviewer controls the next decision." : "Your college membership record is marked rejected. Cloud application resubmission is unavailable in this build; contact your college reviewer."}</EntryNote>
        {auth.membership?.reviewReason ? <EntryNote>Review reason: {auth.membership.reviewReason}</EntryNote> : null}
        {auth.mode === "emulator" ? <EntryLink label="Correct details and resubmit" tint={c.yellow} onPress={() => navigation.navigate("EntryID")} /> : null}
        <EntryLink label="Refresh membership" disabled={auth.busy || !auth.selectedCollegeId} onPress={() => auth.retryMembership()} />
        <EntryLink label="Choose another college" onPress={() => navigation.navigate("EntryColleges")} />
        <EntryLink label="Sign out" disabled={auth.busy} onPress={() => auth.signOut().catch(() => undefined)} />
        {auth.error ? <Text accessibilityRole="alert" style={s.error}>{auth.error}</Text> : null}
      </EntryFrame>
    );
  }
  return (
    <EntryFrame
      navigation={navigation}
      title="LET’S TRY THAT AGAIN"
      subtitle="Rejection preview · you can correct your request."
      action="Update & resubmit"
      onAction={() => go("EntryID", { approval: "none" })}
    >
      <EntryHero kind="id" />
      <EntryNote tint={c.yellow}>
        {data.reason || "Your ID needs another review."}
      </EntryNote>
      <Text style={s.text}>
        Check that your college name, student number and photo are readable. You
        can replace the image and update your details.
      </Text>
      <EntryLink
        label="Choose another college"
        onPress={() => go("EntryColleges", { approval: "none" })}
      />
    </EntryFrame>
  );
}
export function EntryApprovedScreen({ navigation }: any) {
  const { go, college } = useEntryNav(navigation);
  return (
    <EntryFrame
      navigation={navigation}
      title="APPROVAL SUCCESS"
      subtitle="Sample decision · no live membership granted"
      action="Continue"
      onAction={() => go("EntryHype")}
    >
      <EntryHero
        kind="check"
        title="You’re approved!"
        body={`Welcome to ${college.label}.`}
      />
      <EntryNote tint={c.mint}>
        Now create your profile and find your vibe.
      </EntryNote>
    </EntryFrame>
  );
}
export function EntryHypeScreen({ navigation }: any) {
  const { go } = useEntryNav(navigation);
  return (
    <EntryFrame
      navigation={navigation}
      title="YOU’RE IN!"
      subtitle="Welcome to the chaos, builder."
      action="Let’s build my profile"
      onAction={() => go("EntryProfile")}
    >
      <EntryHero kind="team" />
      <EntryNote>
        WHAT’S NEXT?{"\n"}✓ Create your public profile{"\n"}✓ Take six fun Vibe
        questions{"\n"}✓ Explore your college’s Tribes
      </EntryNote>
    </EntryFrame>
  );
}
function SetupSignOut() {
  const auth = useFirebaseSession();
  const [error, setError] = useState('');
  if (auth.mode === 'preview') return null;
  return <><EntryLink label="Sign out of setup" disabled={auth.busy} onPress={() => { setError(''); auth.signOut().catch((e) => setError(e instanceof Error ? e.message : 'Sign-out failed. Retry.')); }} />{error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}</>;
}
export function EntryProfileScreen({ navigation }: any) {
  const { go, draft, setDraft, data } = useEntryNav(navigation);
  const auth = useFirebaseSession();
  const [username, setUsername] = useState(data.username),
    [errors, setErrors] = useState<Record<string, string>>({});
  const nameRef = useRef<TextInput>(null),
    userRef = useRef<TextInput>(null);
  return (
    <EntryFrame
      navigation={navigation}
      title="CREATE YOUR PROFILE"
      subtitle="Your public identity, your way."
      action="Choose my avatar"
      onAction={() => {
        const e: Record<string, string> = {};
        if (!draft.publicName.trim()) e.name = "Enter a display name.";
        if (!(auth.mode === "preview" ? /^[a-zA-Z0-9_]{3,24}$/ : /^[a-z]{4,20}$/).test(username))
          e.username = auth.mode === "preview" ? "Use 3–24 letters, numbers or underscores." : "Use 4–20 lowercase letters only.";
        setErrors(e);
        if (e.name) nameRef.current?.focus();
        else if (e.username) userRef.current?.focus();
        else
          go("EntryAvatar", {
            username,
            publicName: draft.publicName.trim(),
            publicBio: draft.bio,
          });
      }}
    >
      <EntryHero kind="mascot" />
      <EntryField
        label="Public display name"
        value={draft.publicName}
        onChange={(v) => setDraft((x) => ({ ...x, publicName: v }))}
        maxLength={40}
        error={errors.name}
        inputRef={nameRef}
      />
      {auth.mode === "preview" && <EntryLink
        label="Use verification name as display name"
        disabled={!draft.realName}
        onPress={() => setDraft((x) => ({ ...x, publicName: x.realName }))}
      />}
      <EntryField
        label="Username"
        value={username}
        onChange={setUsername}
        maxLength={24}
        error={errors.username}
        inputRef={userRef}
      />
      <EntryField
        label="Bio (optional)"
        value={draft.bio}
        onChange={(v) => setDraft((x) => ({ ...x, bio: v }))}
        maxLength={140}
        multiline
      />
      {auth.mode === "preview" && <EntryLink
        label="Use fictional profile details"
        onPress={() => {
          setDraft((x) => ({
            ...x,
            publicName: "Sandesh Shirse",
            bio: "Building things. Finding my people.",
          }));
          setUsername("your_vibe");
        }}
      />}
      <EntryNote>
        {auth.mode === "preview" ? "Usernames are checked for format here. Availability needs a server check." : "Your username is reserved atomically when you save this public profile. Only 4–20 lowercase letters are accepted. Your verification information stays private."}
      </EntryNote>
      <SetupSignOut />
    </EntryFrame>
  );
}
export function EntryAvatarScreen({ navigation }: any) {
  const { go, data, draft, setDraft } = useEntryNav(navigation);
  const auth = useFirebaseSession();
  const [avatar, setAvatar] = useState(data.avatar),
    [error, setError] = useState("");
  const choosePhoto = async () => {
    try {
      const r = await chooseImage({
        mediaTypes: ["images"],
        quality: 0.65,
      });
      if (r.canceled) return;
      const a = r.assets[0];
      if (a.fileSize && a.fileSize > 5 * 1024 * 1024) {
        setError("Choose a profile image under 5 MB.");
        return;
      }
      setDraft((x) => ({ ...x, publicPhoto: a.uri }));
    } catch (error) {
      setError(imageSelectionError(error, "Could not select a photo. You can choose an avatar instead."));
    }
  };
  return (
    <EntryFrame
      navigation={navigation}
      title="CHOOSE YOUR AVATAR"
      subtitle="Pick a face that represents your vibe."
      action="Preview my profile"
      onAction={() => go("EntryProfilePreview", { avatar })}
    >
      <View style={[s.grid, { justifyContent: "center", paddingVertical: 25 }]}>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <Action
            key={i}
            label={`Choose avatar ${i + 1}`}
            selected={avatar === i && !draft.publicPhoto}
            onPress={() => {
              setAvatar(i);
              setDraft((x) => ({ ...x, publicPhoto: "" }));
            }}
            style={[
              s.card,
              {
                alignItems: "center",
                backgroundColor:
                  avatar === i && !draft.publicPhoto ? c.yellow : c.paper,
                padding: 10,
              },
            ]}
          >
            <Avatar size={72} variant={i} />
            <Text style={s.small}>
              {avatar === i && !draft.publicPhoto
                ? "✓ Selected"
                : `Avatar ${i + 1}`}
            </Text>
          </Action>
        ))}
      </View>
      {auth.mode === "preview" && <EntryLink label="Choose my own profile photo" onPress={choosePhoto} />}
      {draft.publicPhoto && (
        <>
          <Image
            source={{ uri: draft.publicPhoto }}
            style={{
              height: 150,
              width: 150,
              borderRadius: 75,
              alignSelf: "center",
            }}
            accessibilityLabel="Profile photo preview"
          />
          <EntryLink
            label="Remove profile photo"
            onPress={() => setDraft((x) => ({ ...x, publicPhoto: "" }))}
          />
          <Text style={s.small}>
            Photo is session-only. Your selected avatar remains the saved
            fallback until uploads are connected.
          </Text>
        </>
      )}
      {error && (
        <Text role="alert" style={s.error}>
          {error}
        </Text>
      )}
    </EntryFrame>
  );
}
export function EntryProfilePreviewScreen({ navigation }: any) {
  const { go, data, draft } = useEntryNav(navigation);
  const auth = useFirebaseSession();
  const [saving, setSaving] = useState(false), [error, setError] = useState("");
  const lock = useRef(false);
  const publish = async () => {
    if (auth.mode === "preview") { await go("EntryCreated"); return; }
    if (lock.current || !auth.membership?.collegeId) return;
    lock.current = true; setSaving(true); setError("");
    try { await saveStudentProfile(auth.membership.collegeId, { username: data.username, displayName: draft.publicName, bio: draft.bio, avatar: data.avatar }); }
    catch (e) { setError(e instanceof Error ? e.message : "Profile save failed. Retry."); }
    finally { lock.current = false; setSaving(false); }
  };
  return (
    <EntryFrame
      navigation={navigation}
      title="PROFILE PREVIEW"
      subtitle="This is how your public profile will look."
      action="Keep profile & continue"
      disabled={saving}
      onAction={publish}
    >
      <View style={[s.card, { alignItems: "center", paddingVertical: 25 }]}>
        <View
          style={{
            position: "absolute",
            height: 100,
            backgroundColor: c.lavender,
            left: 0,
            right: 0,
            top: 0,
            borderTopLeftRadius: 14,
            borderTopRightRadius: 14,
          }}
        />
        {draft.publicPhoto ? (
          <Image
            source={{ uri: draft.publicPhoto }}
            accessibilityLabel="Profile photo preview"
            style={{ width: 120, height: 120, borderRadius: 60 }}
          />
        ) : (
          <Avatar size={120} variant={data.avatar} />
        )}
        <Text style={{ fontFamily: f.bold, fontSize: 24, color: c.ink }}>
          @{data.username}
        </Text>
        <Text style={s.bold}>{draft.publicName || "Your display name"}</Text>
        <Text style={s.text}>{draft.bio || "Your story starts here."}</Text>
        <Tags tags={["Add interests after your Vibe test"]} />
      </View>
      <EntryLink
        label="Edit public profile"
        onPress={() => navigation.popTo("EntryProfile")}
      />
      <Text style={s.small}>
        Not published. Profile preview does not expose your ID image or phone
        number.
      </Text>
      {saving ? <EntryNote>Saving your public profile…</EntryNote> : null}
      {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
    </EntryFrame>
  );
}
export function EntryCreatedScreen({ navigation }: any) {
  const { go, data, draft, college } = useEntryNav(navigation);
  return (
    <EntryFrame
      navigation={navigation}
      title="PROFILE CREATED!"
      subtitle="Let’s find your vibe."
      action="Continue to Vibe intro"
      onAction={() => go("EntryVibeIntro")}
    >
      <EntryHero kind="check" />
      <EntryNote>
        {draft.publicName || "Your public profile"}
        {"\n"}@{data.username}
        {"\n"}
        {college.name}
      </EntryNote>
      <Text style={s.small}>
        Your profile is a local draft until the Vibe test is complete.
      </Text>
    </EntryFrame>
  );
}
export function EntryVibeIntroScreen({ navigation }: any) {
  const { go } = useEntryNav(navigation);
  const auth = useFirebaseSession();
  return (
    <EntryFrame
      navigation={navigation}
      title="LET’S FIND YOUR VIBE"
      subtitle="Six questions. Zero right or wrong answers."
      action="Start Vibe test"
      onAction={() => auth.mode === "preview" ? go("EntryVibeQuestion") : navigation.navigate("EntryVibeQuestion")}
    >
      <EntryHero kind="team" />
      <EntryNote>
        Tell us about your mood, interests and what matters to you.{"\n\n"}•
        Takes about 2–3 minutes{"\n"}• Progress saves after each answer{"\n"}•
        Results reflect your choices, not a psychological diagnosis
      </EntryNote>
      <SetupSignOut />
    </EntryFrame>
  );
}
export function EntryVibeQuestionScreen({ navigation }: any) {
  const { go, data } = useEntryNav(navigation);
  const auth = useFirebaseSession();
  const setup = useStudentSetup();
  const connected = auth.mode !== "preview";
  const answersFromServer = setup.record?.answers.map((answer, i) => introCatalogue.questions[i].options.findIndex((o) => o.id === answer.optionId)) || [];
  const savedAnswers = connected ? answersFromServer : data.answers;
  const [remoteError, setRemoteError] = useState(""), [remoteSaving, setRemoteSaving] = useState(false);
  const lock = useRef(false);
  const [index, setIndex] = useState(Math.min(savedAnswers.length, 5)),
    [selected, setSelected] = useState<number | null>(
      savedAnswers[Math.min(savedAnswers.length, 5)] ?? null,
    );
  const q = vibeQuestions[index];
  const next = async () => {
    if (selected === null || lock.current) return;
    if (connected) {
      if (!setup.record || !auth.membership?.collegeId) return;
      lock.current = true; setRemoteSaving(true); setRemoteError("");
      try {
        await saveIntroAnswer(auth.membership.collegeId, introCatalogue.questions[index].id, introCatalogue.questions[index].options[selected].id, setup.record.revision);
        if (index < 5) { setIndex(index + 1); setSelected(savedAnswers[index + 1] ?? null); }
        else if (setup.record.answers.length === 6) navigation.navigate("EntryVibeResult");
      } catch (e) { setRemoteError(e instanceof Error ? e.message : "Answer could not be saved. Retry."); }
      finally { lock.current = false; setRemoteSaving(false); }
      return;
    }
    const answers = [...data.answers];
    answers[index] = selected;
    const { save } = entry;
    if (
      await save({
        answers,
        stage: index === 5 ? "EntryVibeResult" : "EntryVibeQuestion",
      })
    ) {
      if (index === 5) navigation.navigate("EntryVibeResult");
      else {
        setIndex(index + 1);
        setSelected(answers[index + 1] ?? null);
      }
    }
  };
  const entry = useOnboarding();
  return (
    <EntryFrame
      navigation={navigation}
      title={q.title.toUpperCase()}
      subtitle={`Question ${index + 1} of 6`}
      action={index === 5 ? "See my Vibe summary" : "Next question"}
      disabled={selected === null || remoteSaving}
      onAction={next}
    >
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 6, now: index + 1 }}
        accessibilityLabel={`Quiz progress ${index + 1} of 6`}
        style={{
          height: 10,
          borderWidth: 1.5,
          borderColor: c.ink,
          borderRadius: 6,
          marginVertical: 18,
          overflow: "hidden",
        }}
      >
        <View
          style={{
            height: "100%",
            width: `${((index + 1) / 6) * 100}%`,
            backgroundColor: c.yellow,
          }}
        />
      </View>
      <View style={s.grid}>
        {q.options.map((t, i) => (
          <View key={t} style={{ width: "48%" }}>
            <Action
              label={t}
              selected={selected === i}
              disabled={remoteSaving}
              onPress={() => setSelected(i)}
              style={[
                s.choice,
                { backgroundColor: selected === i ? c.yellow : c.paper },
              ]}
            >
              <EntrySticker kind={q.icon} size={62} />
              <Text style={[s.bold, { textAlign: "center", fontSize: 15 }]}>
                {t}
              </Text>
              {selected === i && <Icon name="check" size={18} />}
            </Action>
          </View>
        ))}
      </View>
      {index > 0 && (
        <EntryLink
          label="Previous question"
          onPress={() => {
            setIndex(index - 1);
            setSelected(savedAnswers[index - 1] ?? null);
          }}
        />
      )}
      <Text style={[s.small, { marginTop: 15 }]}>
        Your committed answers resume after reopening. You can review earlier
        choices.
      </Text>
      {remoteSaving ? <EntryNote>Saving this answer privately…</EntryNote> : null}
      {remoteError ? <Text accessibilityRole="alert" style={s.error}>{remoteError}</Text> : null}
      <SetupSignOut />
    </EntryFrame>
  );
}
export function EntryVibeResultScreen({ navigation }: any) {
  const { data, save, draft, college, clearPrivate } = useOnboarding();
  const auth = useFirebaseSession();
  const setup = useStudentSetup();
  const connected = auth.mode !== "preview";
  const committedAnswers = connected ? (setup.record?.answers.map((a, i) => introCatalogue.questions[i].options.findIndex((o) => o.id === a.optionId)) || []) : data.answers;
  const lock = useRef(false);
  const [error, setError] = useState(""),
    [saving, setSaving] = useState(false);
  const tags = committedAnswers
    .map((a, i) => vibeQuestions[i].tags[a])
    .filter((x, i, a) => a.indexOf(x) === i);
  const finish = async () => {
    if (lock.current) return;
    if (connected) {
      if (!auth.membership?.collegeId) return;
      lock.current = true; setSaving(true); setError("");
      try { await completeIntro(auth.membership.collegeId); clearPrivate(); }
      catch (e) { setError(e instanceof Error ? e.message : "Completion was not saved. Retry."); }
      finally { lock.current = false; setSaving(false); }
      return;
    }
    if (!draft.publicName) {
      setError(
        "Your public name was cleared after reopening. Re-enter your profile details; your answers are saved.",
      );
      return;
    }
    setSaving(true);
    setError("");
    try {
      await AsyncStorage.setItem(
        PROFILE_KEY,
        JSON.stringify({
          name: draft.publicName,
          headline: `@${data.username} · ${college.label}`,
          bio: draft.bio,
          avatar: data.avatar,
          tags: tags.slice(0, 6),
        }),
      );
      if (await save({ stage: "EntryHome", complete: true })) {
        clearPrivate();
        navigation.reset({ index: 0, routes: [{ name: "StudentTabs" }] });
      }
    } catch {
      setError("Could not save your public profile. Try again.");
    } finally {
      setSaving(false);
    }
  };
  return (
    <EntryFrame
      navigation={navigation}
      title="YOUR VIBE, IN SIX CHOICES"
      subtitle="A starting point. You’ll keep evolving."
      action={connected ? "Save summary & enter college" : "Enter my college preview"}
      disabled={committedAnswers.length !== 6 || saving}
      onAction={finish}
    >
      <EntryHero kind="confetti" />
      <Tags tags={tags} />
      <View style={[s.card, { marginTop: 18 }]}>
        {committedAnswers.map((a, i) => (
          <View key={i} style={{ gap: 5, marginVertical: 7 }}>
            <Text style={s.small}>{vibeQuestions[i].title}</Text>
            <Text style={s.bold}>{vibeQuestions[i].options[a]}</Text>
          </View>
        ))}
      </View>
      <EntryNote>
        Your Vibe tags come directly from your answers. No compatibility
        percentage or personality score is invented.
      </EntryNote>
      {connected && <EntryNote>{setup.record?.summary?.text}{"\n"}Introductory summary {introCatalogue.version} · six self-reported choices only. No DNA categories are marked complete. This is not a scientific personality assessment.</EntryNote>}
      <EntryLink
        label="Review my Vibe answers"
        onPress={() => navigation.navigate("EntryVibeQuestion")}
      />
      {!connected && <EntryLink
        label="Re-enter public profile details"
        onPress={() => navigation.navigate("EntryProfile")}
      />}
      {error && (
        <Text role="alert" style={s.error}>
          {error}
        </Text>
      )}
    </EntryFrame>
  );
}
export function EntryCreateGroupScreen({ navigation }: any) {
  return <AdminCreateGroupScreen navigation={navigation} />;
}

export function EntryAdminScreen({ navigation }: any) {
  return <AdminDashboardScreen navigation={navigation} />;
}

export function EntryAdminReviewScreen({ navigation }: any) {
  return (
    <AdminReviewScreen
      navigation={navigation}
      route={{ params: { id: "sample-1" } }}
    />
  );
}

export function EntryAdminSettingsScreen({ navigation }: any) {
  return <AdminAccessScreen navigation={navigation} />;
}

export function EntryHelpScreen({ navigation }: any) {
  return (
    <EntryFrame
      navigation={navigation}
      title="A LITTLE HELP"
      subtitle="Getting into your college community"
    >
      <EntryHero kind="mascot" />
      <EntryNote>
        College email: use the address issued by your institution.{"\n\n"}ID
        photo: include all four corners, with your name and student number
        readable.{"\n\n"}Waiting: approval depends on your group creator
        reviewing the request.{"\n\n"}Rejected: read the reason, correct your
        details and resubmit.
      </EntryNote>
      <EntryLink
        label="Read privacy preview"
        onPress={() => navigation.navigate("EntryPolicies")}
      />
    </EntryFrame>
  );
}
export function EntryPoliciesScreen({ navigation }: any) {
  return (
    <EntryFrame
      navigation={navigation}
      title="TERMS & PRIVACY PREVIEW"
      subtitle="Final policies are required before live signup"
    >
      <EntryHero kind="values" />
      <EntryNote>
        This interface does not create an authenticated account or upload your
        ID. Email, phone, ID images and verification details stay in session
        memory. Sample progress and public profile choices can be saved on this
        device.{"\n\n"}The connected service must explain who can review IDs,
        retention, deletion, consent and account rights before collecting real
        documents.
      </EntryNote>
      <Text style={s.small}>
        This explanatory screen is not a final legal policy or agreement.
      </Text>
    </EntryFrame>
  );
}
export function EntryMissingCollegeScreen({ navigation }: any) {
  const { go } = useEntryNav(navigation);
  return (
    <EntryFrame
      navigation={navigation}
      title="CAN’T FIND YOUR COLLEGE?"
      subtitle="Start a campus community"
    >
      <EntryHero kind="college" />
      <EntryNote>
        If your college doesn’t have a group, its first creator can set one up
        and become its admin. Existing groups keep their original creator.
      </EntryNote>
      <EntryLink
        label="Start as group creator"
        tint={c.yellow}
        onPress={() => go("EntrySignIn", { role: "creator", verified: false })}
      />
      <EntryLink
        label="Back to college groups"
        onPress={() => navigation.goBack()}
      />
    </EntryFrame>
  );
}
