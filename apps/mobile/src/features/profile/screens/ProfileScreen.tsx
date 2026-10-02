import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Animated,
  Easing,
  TextInput,
  Switch,
  ActivityIndicator,
  Platform,
  AppState,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { colors as c, fonts as f, radius } from "../../../shared/theme/tokens";
import {
  Avatar,
  Icon,
  Scribble,
  IconName,
} from "../../../shared/components/Artwork";
import {
  Action,
  PrimaryAction,
  MotionContext,
  CircleButton,
  Heading,
  Sheet,
} from "../../../shared/components/Primitives";
import {
  initialProfile,
  availableTags,
  Profile,
  validateProfile,
} from "../data/profile";
import { useLab } from "../../dna/state/LabState";
import { useFocusEffect, useIsFocused } from "@react-navigation/native";
import { useConnections } from "../../connections/state/Connections";
import { useTribes } from "../../tribes/state/Tribes";
import { useOnboarding } from "../../onboarding/state/Onboarding";
const STORAGE = "vibecheck.profile-preview.v1";
type Panel = "edit" | "tags" | "dna" | "settings" | "menu" | null;
export function ProfileScreen({ navigation, route }: any) {
  const entry = useOnboarding();
  const inset = useSafeAreaInsets();
  const focused = useIsFocused();
  const { mutual, incoming } = useConnections();
  const { plans } = useTribes();
  const nameInput = useRef<TextInput>(null);
  const savePending = useRef(false);
  const [profile, setProfile] = useState<Profile>(initialProfile),
    [draft, setDraft] = useState<Profile>(initialProfile);
  const [panel, setPanel] = useState<Panel>(null),
    [ready, setReady] = useState(false),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const { systemReduced, pauseMotion, setPauseMotion, reduced } = useLab();
  const float = useRef(new Animated.Value(0)).current;
  const entrance = useRef(new Animated.Value(0)).current;
  const close = useCallback(() => {
    setPanel(null);
    setError("");
  }, []);
  useFocusEffect(
    useCallback(() => {
      let alive = true;
      AsyncStorage.getItem(STORAGE)
        .then((value) => {
          if (!alive) return;
          if (value) {
            try {
              const p = JSON.parse(value);
              if (
                typeof p.name === "string" &&
                typeof p.headline === "string" &&
                typeof p.bio === "string" &&
                Number.isInteger(p.avatar) &&
                p.avatar >= 0 &&
                p.avatar < 9 &&
                Array.isArray(p.tags) &&
                p.tags.every((t: unknown) => typeof t === "string") &&
                !validateProfile(p)
              )
                setProfile(p);
            } catch {
              setNotice(
                "Your saved preview could not be read. Showing the sample profile.",
              );
            }
          }
        })
        .catch(
          () =>
            alive &&
            setNotice(
              "Local storage is unavailable. You can still try the profile.",
            ),
        )
        .finally(() => alive && setReady(true));
      return () => {
        alive = false;
      };
    }, []),
  );
  useEffect(() => {
    float.setValue(0);
    if (reduced || !focused) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [float, reduced, focused]);
  useEffect(() => {
    if (!ready) return;
    Animated.timing(entrance, {
      toValue: 1,
      duration: reduced ? 0 : 420,
      useNativeDriver: true,
    }).start();
  }, [ready, reduced, entrance]);
  const open = (next: Panel) => {
    setDraft({ ...profile, tags: [...profile.tags] });
    setError("");
    setPanel(next);
  };
  useEffect(() => {
    if (ready && route.params?.editProfile) {
      open("edit");
      navigation.setParams({ editProfile: false });
    }
  }, [ready, route.params?.editProfile]);
  const save = async () => {
    if (savePending.current) return;
    const invalid = validateProfile(draft);
    if (invalid) {
      setError(invalid);
      nameInput.current?.focus();
      return;
    }
    savePending.current = true;
    setSaving(true);
    setError("");
    const cleaned = {
      ...draft,
      name: draft.name.trim(),
      headline: draft.headline.trim(),
      bio: draft.bio.trim(),
    };
    try {
      await AsyncStorage.setItem(STORAGE, JSON.stringify(cleaned));
      setProfile(cleaned);
      close();
      setNotice("Your profile preview is saved on this device.");
    } catch {
      setError(
        "Could not save on this device. Your edits are still here—try again.",
      );
    } finally {
      savePending.current = false;
      setSaving(false);
    }
  };
  const toggle = (tag: string) =>
    setDraft((p) => ({
      ...p,
      tags: p.tags.includes(tag)
        ? p.tags.filter((t) => t !== tag)
        : p.tags.length < 6
          ? [...p.tags, tag]
          : p.tags,
    }));
  const doodle = (
    name: IconName,
    size: number,
    left: number,
    top: number,
    rotation: string,
  ) => (
    <Animated.View
      pointerEvents="none"
      style={{
        position: "absolute",
        left,
        top,
        transform: [
          {
            translateY: float.interpolate({
              inputRange: [0, 1],
              outputRange: [0, -7],
            }),
          },
          { rotate: rotation },
        ],
      }}
    >
      <Icon
        name={name}
        size={size}
        fill={name === "star" ? c.yellow : "none"}
        stroke={1.5}
      />
    </Animated.View>
  );
  if (!ready)
    return (
      <View style={s.loading}>
        <Icon name="spark" size={38} />
        <Text style={s.loadingText}>Finding your little corner…</Text>
        <ActivityIndicator color={c.purple} />
      </View>
    );
  return (
    <MotionContext.Provider value={reduced}>
      <View style={s.root}>
        <View style={[s.frame, { paddingTop: inset.top }]}>
          <View style={s.header}>
            <CircleButton
              icon="menu"
              label="Open profile menu"
              onPress={() => open("menu")}
            />
            <View style={s.headerTitle}>
              <Text style={s.brand}>VIBECHECK</Text>
              <Text accessibilityRole="header" style={s.pageTitle}>
                PROFILE
              </Text>
            </View>
            <CircleButton
              icon="settings"
              label="Profile settings"
              onPress={() => open("settings")}
            />
          </View>
          <ScrollView
            style={s.scroll}
            contentContainerStyle={s.content}
            showsVerticalScrollIndicator
            keyboardShouldPersistTaps="handled"
          >
            <Animated.View
              style={{
                opacity: entrance,
                transform: [
                  {
                    translateY: entrance.interpolate({
                      inputRange: [0, 1],
                      outputRange: [10, 0],
                    }),
                  },
                ],
              }}
            >
              <View style={s.hero}>
                <Text style={s.eyebrow}>YOUR LITTLE CORNER OF CAMPUS</Text>
                <View style={s.artZone}>
                  {doodle("star", 37, 21, 28, "-14deg")}
                  {doodle("bolt", 26, 260, 12, "12deg")}
                  {doodle("heart", 24, 268, 100, "18deg")}
                  {doodle("spark", 22, 53, 118, "-8deg")}
                  <View style={s.avatar}>
                    <Avatar variant={profile.avatar} size={132} />
                    <View style={s.avatarEdit}>
                      <CircleButton
                        label="Edit profile and avatar"
                        icon="edit"
                        onPress={() => open("edit")}
                      />
                    </View>
                  </View>
                </View>
                <View style={s.nameRow}>
                  <Text accessibilityRole="header" style={s.name}>
                    {profile.name}
                  </Text>
                  <Icon name="star" size={23} fill={c.yellow} />
                </View>
                <Text style={s.headline}>
                  {profile.headline || "Your story starts here."}
                </Text>
                <View style={s.college}>
                  <Icon name="home" size={14} />
                  <Text style={s.collegeText}>Indira College · Pune</Text>
                </View>
                <Action
                  label="Edit profile"
                  onPress={() => open("edit")}
                  style={s.edit}
                >
                  <Icon name="edit" size={14} />
                  <Text style={s.editText}>Edit profile</Text>
                </Action>
              </View>
              <View style={s.stats}>
                {[
                  [String(mutual.length), "Connections"],
                  [
                    String(
                      new Set(plans.filter((p) => p.joined).map((p) => p.tribe))
                        .size,
                    ),
                    "Tribes",
                  ],
                  [String(incoming.length), "Requests"],
                ].map(([n, label], i) => (
                  <Action
                    stretch
                    key={label}
                    label={`View my ${label.toLowerCase()}`}
                    onPress={() =>
                      navigation.navigate(
                        label === "Connections"
                          ? "Friends"
                          : label === "Tribes"
                            ? "Tribes"
                            : "Requests",
                      )
                    }
                    style={[s.stat, i > 0 && s.statBorder]}
                  >
                    <Text style={s.statValue}>{n}</Text>
                    <Text style={s.statLabel}>{label}</Text>
                  </Action>
                ))}
              </View>
              <View style={s.quote}>
                <Text style={s.quoteMark}>“</Text>
                <Text style={s.quoteText}>
                  {profile.bio || "Still figuring out my vibe. Stay tuned."}
                </Text>
                <View style={s.quoteStar}>
                  <Icon name="spark" size={26} />
                </View>
              </View>
              <View style={s.section}>
                <Heading>THE VIBE PREVIEW</Heading>
                <Action
                  label="View my full Vibe Peek"
                  onPress={() => navigation.navigate("VibePeek")}
                  style={{
                    minHeight: 44,
                    justifyContent: "center",
                    alignItems: "flex-end",
                  }}
                >
                  <Text style={s.editText}>View full →</Text>
                </Action>
                <View style={s.traits}>
                  {[
                    ["spark", "Creative", c.lavender],
                    ["heart", "Empathetic", c.mint],
                    ["bolt", "Ambitious", c.yellow],
                  ].map(([icon, label, color]) => (
                    <View key={label} style={s.trait}>
                      <View style={[s.traitIcon, { backgroundColor: color }]}>
                        <Icon name={icon as IconName} size={27} />
                      </View>
                      <Text style={s.traitText}>{label}</Text>
                    </View>
                  ))}
                </View>
              </View>
              <View style={s.cardRow}>
                <View style={s.cardColumn}>
                  <Action
                    stretch
                    label="Open my Vibe DNA"
                    onPress={() => {
                      close();
                      navigation.navigate("ProfileDNA");
                    }}
                    style={[s.featureCard, { backgroundColor: c.lavender }]}
                  >
                    <View style={s.cardTop}>
                      <Icon name="dna" size={34} />
                      <Icon name="arrow" size={20} />
                    </View>
                    <Text style={s.cardTitle}>MY VIBE DNA</Text>
                    <Text style={s.cardCopy}>
                      The bits that make{"\n"}you, you.
                    </Text>
                    <Scribble />
                  </Action>
                </View>
                <View style={s.cardColumn}>
                  <Action
                    stretch
                    label="Explore and edit interest tags"
                    onPress={() => navigation.navigate("ExploreTags")}
                    style={[s.featureCard, { backgroundColor: c.mint }]}
                  >
                    <View style={s.cardTop}>
                      <Icon name="tag" size={31} />
                      <Icon name="arrow" size={20} />
                    </View>
                    <Text style={s.cardTitle}>EXPLORE TAGS</Text>
                    <Text style={s.cardCopy}>
                      Find your people.{"\n"}Start with your things.
                    </Text>
                    <Text style={s.cardFooter}>
                      {profile.tags.length} tags · make it yours
                    </Text>
                  </Action>
                </View>
              </View>
              <PrimaryAction
                label="Check compatibility with a mutual friend"
                onPress={() => navigation.navigate("Friends")}
              />
              <View style={{ marginTop: 12 }}>
                <PrimaryAction
                  label="Explore expanded Duel"
                  onPress={() => navigation.navigate("DuelStart")}
                />
              </View>
              <View style={{ marginTop: 12 }}>
                <PrimaryAction
                  label="Open onboarding preview"
                  onPress={async () => {
                    if (await entry.save({ stage: "EntryWelcome" }))
                      navigation.reset({
                        index: 0,
                        routes: [{ name: "EntryWelcome" }],
                      });
                  }}
                />
              </View>
              <View style={s.section}>
                <Heading aside="Tap to remix">CURRENT OBSESSIONS</Heading>
                <View style={s.tags}>
                  {profile.tags.length ? (
                    profile.tags.map((tag) => (
                      <Action
                        key={tag}
                        label={`Edit interest ${tag}`}
                        onPress={() => open("tags")}
                        style={s.tag}
                      >
                        <Text style={s.tagText}>{tag}</Text>
                        <Icon name="spark" size={13} />
                      </Action>
                    ))
                  ) : (
                    <Text style={s.copy}>
                      No tags yet. Add the things you love.
                    </Text>
                  )}
                </View>
              </View>
              <View style={s.roundCard}>
                <View style={s.roundArt}>
                  <Icon name="chat" size={32} />
                  <View style={{ position: "absolute", right: 0, bottom: 0 }}>
                    <Icon name="star" size={22} fill={c.yellow} />
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={s.roundTitle}>GOOD VIBES. REAL PEOPLE.</Text>
                  <Text style={s.copy}>
                    Your next inside joke starts with a connection.
                  </Text>
                </View>
              </View>
              <Text style={s.demo}>PROFILE DESIGN PREVIEW · SAMPLE DATA</Text>
              {notice !== "" && (
                <View style={s.notice}>
                  <Text
                    accessibilityLiveRegion="polite"
                    role="status"
                    style={s.copy}
                  >
                    {notice}
                  </Text>
                  <Action
                    label="Dismiss message"
                    onPress={() => setNotice("")}
                    style={{ padding: 10 }}
                  >
                    <Icon name="close" size={16} />
                  </Action>
                </View>
              )}
            </Animated.View>
          </ScrollView>
          <View style={[s.nav, { paddingBottom: Math.max(inset.bottom, 12) }]}>
            {[
              ["home", "Home"],
              ["search", "Discover"],
              ["tribes", "Tribes"],
              ["chat", "Chats"],
              ["profile", "Profile"],
            ].map(([icon, label]) =>
              label === "Discover" || label === "Tribes" ? (
                <Action
                  key={label}
                  label={
                    label === "Tribes" ? "Browse Tribes" : "Discover people"
                  }
                  onPress={() =>
                    navigation.navigate(
                      label === "Tribes" ? "Tribes" : "Discover",
                    )
                  }
                  style={s.navItem}
                >
                  <Icon
                    name={label === "Tribes" ? "tribes" : "search"}
                    size={22}
                  />
                  <Text style={s.navText}>{label}</Text>
                </Action>
              ) : (
                <View
                  key={label}
                  style={[s.navItem, label === "Profile" && s.navActive]}
                >
                  <Icon
                    name={icon as IconName}
                    size={22}
                    color={label === "Profile" ? c.ink : c.muted}
                  />
                  <Text
                    style={[
                      s.navText,
                      label === "Profile" && {
                        color: c.ink,
                        fontFamily: f.bold,
                      },
                    ]}
                  >
                    {label}
                  </Text>
                  {label !== "Profile" && <Text style={s.soon}>Soon</Text>}
                </View>
              ),
            )}
          </View>
        </View>
        <Sheet
          title={
            panel === "edit"
              ? "MAKE IT YOU"
              : panel === "tags"
                ? "YOUR CURRENT OBSESSIONS"
                : panel === "dna"
                  ? "YOUR VIBE DNA"
                  : panel === "settings"
                    ? "THE LITTLE DETAILS"
                    : "YOUR CORNER"
          }
          visible={panel !== null}
          onClose={close}
        >
          {panel === "edit" && (
            <>
              <Text style={s.copy}>
                Pick your doodle. Keep your personality.
              </Text>
              <View style={s.avatarChoices}>
                {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((v) => (
                  <Action
                    key={v}
                    label={`Choose avatar ${v + 1}`}
                    selected={draft.avatar === v}
                    onPress={() => setDraft((p) => ({ ...p, avatar: v }))}
                    style={[
                      s.avatarChoice,
                      draft.avatar === v && {
                        borderColor: c.ink,
                        backgroundColor: c.yellow,
                      },
                    ]}
                  >
                    <Avatar variant={v} size={74} />
                    {draft.avatar === v && <Icon name="check" size={18} />}
                  </Action>
                ))}
              </View>
              {[
                ["name", "Your name", 40],
                ["headline", "Your one-liner", 70],
                ["bio", "A little about you", 140],
              ].map(([key, label, max]) => (
                <View key={key}>
                  <Text style={s.fieldLabel}>{label}</Text>
                  <TextInput
                    ref={key === "name" ? nameInput : undefined}
                    aria-invalid={key === "name" && !!error}
                    accessibilityLabel={String(label)}
                    value={draft[key as "name" | "headline" | "bio"]}
                    onChangeText={(value) =>
                      setDraft((p) => ({ ...p, [key]: value }))
                    }
                    maxLength={Number(max)}
                    multiline={key === "bio"}
                    style={[
                      s.input,
                      key === "bio" && {
                        minHeight: 86,
                        textAlignVertical: "top",
                      },
                    ]}
                  />
                  <Text style={s.counter}>
                    {draft[key as "name" | "headline" | "bio"].length}/{max}
                  </Text>
                </View>
              ))}
              {error !== "" && (
                <Text accessibilityLiveRegion="polite" style={s.error}>
                  {error}
                </Text>
              )}
              <PrimaryAction
                label={saving ? "Saving…" : "Save my profile"}
                onPress={save}
                disabled={saving}
              />
              <Text style={s.small}>
                Preview edits stay on this device. No account or backend is
                connected.
              </Text>
            </>
          )}
          {panel === "tags" && (
            <>
              <Text style={s.copy}>
                Choose up to 6 things you could talk about forever.{" "}
                {draft.tags.length}/6 selected.
              </Text>
              <View style={s.tags}>
                {availableTags.map((tag) => (
                  <Action
                    key={tag}
                    label={tag}
                    selected={draft.tags.includes(tag)}
                    disabled={
                      !draft.tags.includes(tag) && draft.tags.length >= 6
                    }
                    onPress={() => toggle(tag)}
                    style={[
                      s.tag,
                      draft.tags.includes(tag) && { backgroundColor: c.yellow },
                    ]}
                  >
                    <Text style={s.tagText}>{tag}</Text>
                    <Icon
                      name={draft.tags.includes(tag) ? "check" : "spark"}
                      size={15}
                    />
                  </Action>
                ))}
              </View>
              {error !== "" && (
                <Text accessibilityLiveRegion="polite" style={s.error}>
                  {error}
                </Text>
              )}
              <PrimaryAction
                label={saving ? "Saving…" : "Save my interests"}
                onPress={save}
                disabled={saving}
              />
            </>
          )}
          {panel === "dna" && (
            <>
              <View style={s.dnaHeading}>
                <Icon name="dna" size={50} />
                <Text style={s.dnaName}>THE CREATIVE{"\n"}NIGHT THINKER</Text>
              </View>
              <Text style={s.copy}>
                A snapshot of everyday preferences. Your DNA grows as you answer
                the Vibe Test.
              </Text>
              {[
                ["Social energy", "Small circles", 0.55],
                ["Daily rhythm", "Night owl", 0.85],
                ["Planning style", "Room for spontaneity", 0.65],
              ].map(([label, value, percent]) => (
                <View key={label}>
                  <View style={s.dnaRow}>
                    <Text style={s.fieldLabel}>{label}</Text>
                    <Text style={s.small}>{value}</Text>
                  </View>
                  <View style={s.track}>
                    <View
                      style={[s.bar, { width: `${Number(percent) * 100}%` }]}
                    />
                  </View>
                </View>
              ))}
              <View style={s.info}>
                <Text style={s.copy}>
                  Illustrative DNA only. This preview does not calculate
                  personality or compatibility scores.
                </Text>
              </View>
              <PrimaryAction label="Back to my profile" onPress={close} />
            </>
          )}
          {panel === "settings" && (
            <>
              <PrimaryAction
                label="Open all settings"
                onPress={() => {
                  close();
                  navigation.navigate("Settings");
                }}
              />
              <View style={s.settingRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.fieldLabel}>Pause decorative motion</Text>
                  <Text style={s.copy}>
                    Keep the doodles, skip the floating.
                  </Text>
                </View>
                <Switch
                  accessibilityLabel="Pause decorative motion"
                  value={pauseMotion}
                  onValueChange={setPauseMotion}
                  trackColor={{ false: c.line, true: c.purple }}
                />
              </View>
              {systemReduced && (
                <Text style={s.small}>
                  Your device’s reduced-motion setting is active.
                </Text>
              )}
              <View style={s.info}>
                <Text style={s.copy}>
                  Explore privacy, alerts, safety and account options in the
                  full Settings flow. Preferences stay on this device.
                </Text>
              </View>
            </>
          )}
          {panel === "menu" && (
            <>
              <PrimaryAction
                label="Edit my profile"
                onPress={() => open("edit")}
              />
              <PrimaryAction
                label="Explore my DNA"
                onPress={() => {
                  close();
                  navigation.navigate("Lab");
                }}
              />
              <PrimaryAction
                label="Remix my interests"
                onPress={() => open("tags")}
              />
              <Text style={s.copy}>
                Home, discovery, tribes and chats are the next pages. This build
                focuses on your Profile.
              </Text>
            </>
          )}
        </Sheet>
      </View>
    </MotionContext.Provider>
  );
}
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: c.mint, alignItems: "center" },
  frame: { flex: 1, width: "100%", maxWidth: 460, backgroundColor: c.paper },
  header: {
    paddingHorizontal: 22,
    paddingTop: 18,
    paddingBottom: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: c.line,
  },
  headerTitle: { alignItems: "center" },
  brand: {
    fontFamily: f.bold,
    fontSize: 9,
    letterSpacing: 2.4,
    color: c.muted,
  },
  pageTitle: {
    fontFamily: f.display,
    fontSize: 27,
    letterSpacing: 1,
    color: c.ink,
  },
  scroll: { flex: 1 },
  content: { paddingHorizontal: 22, paddingBottom: 24 },
  hero: { alignItems: "center", paddingTop: 23 },
  eyebrow: {
    fontFamily: f.medium,
    fontSize: 10,
    letterSpacing: 1.5,
    color: c.muted,
  },
  artZone: { width: 320, height: 158, alignItems: "center", paddingTop: 16 },
  avatar: { position: "relative" },
  avatarEdit: { position: "absolute", right: -7, bottom: 1 },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    maxWidth: "100%",
  },
  name: {
    fontFamily: f.display,
    fontSize: 36,
    lineHeight: 45,
    color: c.ink,
    flexShrink: 1,
  },
  headline: {
    fontFamily: f.body,
    fontSize: 13,
    color: c.muted,
    textAlign: "center",
    marginTop: 5,
    lineHeight: 21,
  },
  college: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 8 },
  collegeText: { fontFamily: f.medium, fontSize: 11, color: c.muted },
  edit: {
    flexDirection: "row",
    gap: 7,
    paddingHorizontal: 14,
    paddingVertical: 10,
    minHeight: 44,
    alignItems: "center",
    marginTop: 10,
  },
  editText: {
    fontFamily: f.bold,
    fontSize: 12,
    color: c.ink,
    textDecorationLine: "underline",
  },
  stats: {
    flexDirection: "row",
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 16,
    paddingVertical: 17,
    marginTop: 14,
  },
  stat: { flex: 1, alignItems: "center", gap: 3 },
  statBorder: { borderLeftWidth: 1, borderLeftColor: c.line },
  statValue: {
    fontFamily: f.display,
    fontSize: 26,
    lineHeight: 33,
    color: c.ink,
  },
  statLabel: { fontFamily: f.medium, fontSize: 10, color: c.muted },
  quote: {
    backgroundColor: c.yellow,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: radius.card,
    marginTop: 20,
    paddingLeft: 48,
    paddingRight: 44,
    paddingVertical: 20,
    position: "relative",
    minHeight: 90,
  },
  quoteMark: {
    fontFamily: f.display,
    fontSize: 46,
    position: "absolute",
    left: 17,
    top: 6,
    color: c.ink,
  },
  quoteText: {
    fontFamily: f.medium,
    fontSize: 15,
    lineHeight: 23,
    color: c.ink,
  },
  quoteStar: { position: "absolute", right: 13, bottom: 13 },
  section: { marginTop: 27 },
  traits: { flexDirection: "row", justifyContent: "space-around", gap: 10 },
  trait: { alignItems: "center", gap: 9 },
  traitIcon: {
    width: 57,
    height: 57,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: c.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  traitText: { fontFamily: f.medium, fontSize: 12, color: c.ink },
  cardRow: { flexDirection: "row", gap: 13, marginTop: 27 },
  cardColumn: { flex: 1 },
  featureCard: {
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: radius.card,
    padding: 17,
    minHeight: 180,
    gap: 9,
  },
  cardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  cardTitle: { fontFamily: f.display, fontSize: 20, color: c.ink },
  cardCopy: { fontFamily: f.body, fontSize: 12, lineHeight: 18, color: c.ink },
  cardFooter: {
    fontFamily: f.medium,
    fontSize: 10,
    color: c.ink,
    marginTop: 1,
  },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
  tag: {
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: radius.pill,
    paddingHorizontal: 13,
    paddingVertical: 11,
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: c.paper,
  },
  tagText: { fontFamily: f.medium, fontSize: 12, color: c.ink },
  roundCard: {
    marginTop: 27,
    borderTopWidth: 1,
    borderTopColor: c.line,
    borderBottomWidth: 1,
    borderBottomColor: c.line,
    paddingVertical: 20,
    flexDirection: "row",
    gap: 15,
    alignItems: "center",
  },
  roundArt: { width: 49, height: 49, justifyContent: "center" },
  roundTitle: {
    fontFamily: f.display,
    fontSize: 17,
    color: c.ink,
    marginBottom: 6,
  },
  copy: { fontFamily: f.body, fontSize: 14, color: c.muted, lineHeight: 22 },
  demo: {
    fontFamily: f.medium,
    fontSize: 9,
    letterSpacing: 1.2,
    color: c.muted,
    textAlign: "center",
    marginTop: 24,
  },
  nav: {
    borderTopWidth: 1.5,
    borderTopColor: c.ink,
    paddingHorizontal: 12,
    paddingTop: 10,
    flexDirection: "row",
    justifyContent: "space-around",
    gap: 3,
    backgroundColor: c.paper,
  },
  navItem: {
    flex: 1,
    alignItems: "center",
    paddingTop: 8,
    paddingBottom: 6,
    gap: 4,
    borderRadius: 16,
  },
  navActive: { backgroundColor: c.yellow, borderWidth: 1, borderColor: c.ink },
  navText: { fontFamily: f.medium, fontSize: 9, color: c.muted },
  soon: { fontFamily: f.body, fontSize: 8, color: c.muted },
  loading: {
    flex: 1,
    backgroundColor: c.paper,
    alignItems: "center",
    justifyContent: "center",
    gap: 20,
  },
  loadingText: { fontFamily: f.medium, fontSize: 15, color: c.ink },
  notice: {
    backgroundColor: c.mint,
    padding: 12,
    borderRadius: 14,
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  avatarChoices: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 10,
  },
  avatarChoice: {
    padding: 7,
    borderWidth: 2,
    borderColor: c.line,
    borderRadius: 16,
    alignItems: "center",
    minHeight: 110,
  },
  fieldLabel: {
    fontFamily: f.bold,
    fontSize: 14,
    color: c.ink,
    marginBottom: 8,
  },
  input: {
    fontFamily: f.body,
    fontSize: 16,
    color: c.ink,
    backgroundColor: c.white,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: radius.control,
    padding: 14,
    minHeight: 50,
  },
  counter: {
    fontFamily: f.body,
    fontSize: 10,
    color: c.muted,
    textAlign: "right",
    marginTop: 5,
  },
  error: { fontFamily: f.medium, fontSize: 14, lineHeight: 22, color: c.error },
  small: { fontFamily: f.body, fontSize: 12, lineHeight: 19, color: c.muted },
  dnaHeading: {
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    padding: 18,
    backgroundColor: c.lavender,
    borderRadius: radius.card,
    borderWidth: 1.5,
    borderColor: c.ink,
  },
  dnaName: {
    fontFamily: f.display,
    fontSize: 25,
    lineHeight: 33,
    color: c.ink,
  },
  dnaRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
  },
  track: {
    height: 12,
    backgroundColor: c.line,
    borderRadius: 8,
    overflow: "hidden",
  },
  bar: { height: 12, backgroundColor: c.purple, borderRadius: 8 },
  info: { padding: 16, backgroundColor: c.mint, borderRadius: 16 },
  settingRow: { flexDirection: "row", gap: 14, alignItems: "center" },
});
