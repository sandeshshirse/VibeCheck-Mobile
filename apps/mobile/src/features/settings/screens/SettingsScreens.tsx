import React, { useCallback, useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Platform, Share, Linking } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, usePreventRemove } from "@react-navigation/native";
import {
  SettingsFrame,
  SettingsRow,
  SettingsToggle,
  PreferenceChoice,
  settingsStyles as s,
} from "../../../shared/components/SettingsUI";
import {
  SettingsBanner,
  SettingsSticker,
} from "../../../shared/components/SettingsArtwork";
import {
  Action,
  PrimaryAction,
  Heading,
  Sheet,
  CircleButton,
} from "../../../shared/components/Primitives";
import {
  Avatar,
  StudentAvatar,
  Icon,
} from "../../../shared/components/Artwork";
import {
  TribeEntrance,
  TribeDoodle,
} from "../../../shared/components/TribeArtwork";
import { useSettings, defaults } from "../state/Settings";
import { navigateStudentRoute } from "../../../navigation/studentRoutes.cjs";
import { useLab } from "../../dna/state/LabState";
import { useTribes } from "../../tribes/state/Tribes";
import {
  useDNADetails,
  ratingLabels,
  qualities,
} from "../../dna/state/DNADetails";
import { useProfileSnapshot } from "../../../shared/hooks/useProfileSnapshot";
import { settingSections, helpTopics } from "../data/settings";
import { students } from "../../discovery/data/students";
import { tribes } from "../../tribes/data/tribes";
import { categories } from "../../dna/data/lab";
import { colors as c } from "../../../shared/theme/tokens";
import { useFirebaseSession } from "../../../services/firebase/FirebaseSession";
import { listBlockedStudents, unblockStudent, type BlockedStudent } from "../../../services/firebase/blockingService";
function Info({ children }: { children: React.ReactNode }) {
  return (
    <View style={[s.card, { backgroundColor: c.mint }]}>
      <Text style={s.body}>{children}</Text>
    </View>
  );
}
function useDraftGuard(dirty: boolean, navigation: any) {
  const [pending, setPending] = useState<any>(null);
  usePreventRemove(dirty, ({ data }) => setPending(data.action));
  return (
    <Sheet
      visible={!!pending}
      title="Keep your changes?"
      onClose={() => setPending(null)}
    >
      <Text style={s.body}>
        Your unsaved changes will be lost if you leave.
      </Text>
      <PrimaryAction
        label="Keep editing settings"
        onPress={() => setPending(null)}
      />
      <PrimaryAction
        label="Discard settings changes"
        onPress={() => {
          const action = pending;
          setPending(null);
          navigation.dispatch(action);
        }}
      />
    </Sheet>
  );
}
export function SettingsHomeScreen({ navigation }: any) {
  const { profile } = useProfileSnapshot(),
    { prefs, update } = useSettings();
  const [query, setQuery] = useState("");
  const list = settingSections.filter((x) =>
    `${x.label} ${x.detail}`.toLowerCase().includes(query.toLowerCase().trim()),
  );
  return (
    <SettingsFrame
      navigation={navigation}
      title={"YOUR VIBE.\nYOUR RULES."}
      subtitle="Make room for what matters."
    >
      <SettingsBanner
        art="gear"
        character
        title="You’re in control."
        copy="Fine tune your experience. Protect your peace."
        color={c.yellow}
      />
      <Action
        label="Open account and profile settings"
        onPress={() => navigation.navigate("SettingsAccount")}
        style={s.card}
      >
        <View style={s.row}>
          <Avatar variant={profile.avatar} size={64} />
          <View style={{ flex: 1 }}>
            <Text style={s.title}>{profile.name}</Text>
            <Text style={s.small}>{profile.headline}</Text>
          </View>
          <Icon name="arrow" />
        </View>
      </Action>
      <View
        style={[
          s.input,
          {
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            marginBottom: 18,
          },
        ]}
      >
        <Icon name="search" size={20} />
        <TextInput
          accessibilityLabel="Search settings"
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() =>
            query.trim() &&
            update(
              (p) => ({
                ...p,
                searches: [
                  query.trim(),
                  ...p.searches.filter((x) => x !== query.trim()),
                ].slice(0, 8),
              }),
              "Settings search saved locally.",
            )
          }
          maxLength={60}
          placeholder="Find a setting…"
          placeholderTextColor={c.muted}
          style={[s.body, { flex: 1 }]}
        />
        {query && (
          <CircleButton
            icon="close"
            label="Clear settings search"
            onPress={() => setQuery("")}
          />
        )}
      </View>
      {!query && prefs.searches.length > 0 && (
        <View style={s.wrap}>
          {prefs.searches.map((x) => (
            <Action
              key={x}
              label={`Recent settings search ${x}`}
              onPress={() => setQuery(x)}
              style={s.option}
            >
              <Text style={s.small}>{x}</Text>
            </Action>
          ))}
        </View>
      )}
      {list.length ? (
        list.map((x, i) => (
          <TribeEntrance key={x.route} index={Math.min(i, 5)}>
            <SettingsRow
              art={x.art}
              label={x.label}
              detail={x.detail}
              onPress={() => navigation.navigate(x.route)}
              tone={x.route === "SettingsDanger" ? "#F8D1C5" : undefined}
            />
          </TribeEntrance>
        ))
      ) : (
        <View style={s.card}>
          <Text style={s.title}>No matching setting.</Text>
          <PrimaryAction
            label="Show all settings"
            onPress={() => setQuery("")}
          />
        </View>
      )}
    </SettingsFrame>
  );
}
export function SettingsPrivacyScreen({ navigation }: any) {
  const { prefs, update } = useSettings();
  const auth = useFirebaseSession();
  return (
    <SettingsFrame
      navigation={navigation}
      title={"PROTECT\nYOUR PEACE."}
      subtitle="Choose your audience preferences."
    >
      <SettingsBanner
        art="shield"
        title="Privacy first."
        copy="Your boundaries belong to you."
        color={c.mint}
      />
      <Info>
        These are saved audience preferences for the future account system. They
        do not enforce visibility on an online account in this preview.
      </Info>
      <Heading>Profile visibility</Heading>
      <PreferenceChoice
        art="eye"
        label="Who can see my profile"
        field="profileAudience"
        choices={["Everyone", "My college", "Friends", "Only me"]}
      />
      <SettingsToggle
        art="clipboard"
        label="Show my age"
        detail="Off by default"
        value={prefs.showAge}
        onChange={(v) => update((p) => ({ ...p, showAge: v }))}
      />
      <PreferenceChoice
        art="eye"
        label="Show my location"
        field="locationAudience"
        choices={["My college", "Friends", "Only me"]}
        detail="City only; no precise location"
      />
      <PreferenceChoice
        art="clock"
        label="Last seen"
        field="lastSeenAudience"
        choices={["My college", "Friends", "Only me"]}
      />
      <SettingsToggle
        art="eye"
        label="Include me in discovery"
        value={prefs.discoverable}
        onChange={(v) => update((p) => ({ ...p, discoverable: v }))}
      />
      <Heading>Interactions</Heading>
      <PreferenceChoice
        art="shield"
        label="Who can send soul requests"
        field="requestAudience"
        choices={["My college", "Friends", "Nobody"]}
      />
      <PreferenceChoice
        art="people"
        label="Who can see my Tribes"
        field="tribesAudience"
        choices={["Everyone", "My college", "Friends", "Only me"]}
      />
      <PreferenceChoice
        art="headset"
        label="Allow chat requests from"
        field="chatAudience"
        choices={["My college", "Friends", "Nobody"]}
      />
      <Heading>Data & security</Heading>
      <SettingsRow
        art="eye"
        label="Blocked users"
        detail={auth.mode === "preview" ? `${prefs.blocked.length} sample accounts` : "Manage your private blocked-student list"}
        onPress={() =>
          navigation.navigate("SettingsSafety", { tab: "Blocked" })
        }
      />
      <SettingsRow
        art="shield"
        label="Two-factor authentication"
        detail="Account connection required"
        onPress={() =>
          navigation.navigate("SettingsInfo", { topic: "twofactor" })
        }
      />
      <SettingsRow
        art="download"
        label="My data & permissions"
        onPress={() => navigation.navigate("SettingsData")}
      />
    </SettingsFrame>
  );
}
export function SettingsNotificationsScreen({ navigation }: any) {
  const { prefs, update } = useSettings();
  const rows = [
    ["requests", "Soul Requests", "New connection requests", "heart"],
    ["messages", "Messages", "Replies and conversations", "headset"],
    ["tribes", "Tribe Updates", "Posts, events and announcements", "people"],
    ["matches", "Vibe Matches", "Future discovery suggestions", "flask"],
    ["mentions", "Mentions", "When someone mentions you", "bell"],
    ["duels", "Duel invites & results", "Future friend rounds", "clipboard"],
    ["plans", "Plan reminders", "Future event reminders", "clock"],
  ];
  return (
    <SettingsFrame
      navigation={navigation}
      title={"STAY IN\nYOUR OWN LOOP."}
      subtitle="Choose what gets your attention."
    >
      <SettingsBanner
        art="bell"
        title="Smart alerts. Less noise."
        copy="Keep the updates you care about."
      />
      <Info>
        Notification preferences save locally. Push, email, sound playback and
        scheduled delivery are not connected.
      </Info>
      <Heading>Push notifications</Heading>
      {rows.map(([key, label, detail]) => (
        <SettingsToggle
          key={key}
          art={
            key === "tribes"
              ? "people"
              : key === "matches"
                ? "flask"
                : key === "plans"
                  ? "clock"
                  : "bell"
          }
          label={label}
          detail={detail}
          value={prefs.notifications[key]}
          onChange={(v) =>
            update((p) => ({
              ...p,
              notifications: { ...p.notifications, [key]: v },
            }))
          }
        />
      ))}
      <Heading>Other</Heading>
      {[
        ["email", "Email Notifications", "Weekly vibe summary"],
        ["sounds", "In-app Sounds", "Sound preference"],
        ["previews", "Message previews", "Future lock-screen content"],
      ].map(([key, label, detail]) => (
        <SettingsToggle
          key={key}
          art={key === "sounds" ? "mute" : "bell"}
          label={label}
          detail={detail}
          value={prefs.notifications[key]}
          onChange={(v) =>
            update((p) => ({
              ...p,
              notifications: { ...p.notifications, [key]: v },
            }))
          }
        />
      ))}
      <SettingsRow
        art="clock"
        label="Quiet hours"
        detail={
          prefs.quiet.enabled
            ? `${prefs.quiet.start}–${prefs.quiet.end} · Asia/Kolkata`
            : "Off"
        }
        onPress={() => navigation.navigate("SettingsQuiet")}
      />
      <SettingsRow
        art="shield"
        label="Device notification permissions"
        detail="Push service not connected"
        onPress={() =>
          navigation.navigate("SettingsInfo", { topic: "permissions" })
        }
      />
    </SettingsFrame>
  );
}
export function SettingsQuietScreen({ navigation }: any) {
  const { prefs, busy, update } = useSettings();
  const [draft, setDraft] = useState(prefs.quiet),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  const input = useRef<TextInput>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(prefs.quiet);
  const guard = useDraftGuard(dirty && !saved, navigation);
  useEffect(() => {
    if (saved) navigation.goBack();
  }, [saved, navigation]);
  const save = async () => {
    if (
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.start) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(draft.end) ||
      draft.start === draft.end ||
      draft.days.length === 0
    ) {
      setError(
        "Use different start and end times in HH:MM format, and choose at least one day.",
      );
      input.current?.focus();
      return;
    }
    setError("");
    if (await update((p) => ({ ...p, quiet: draft }))) setSaved(true);
  };
  return (
    <SettingsFrame
      navigation={navigation}
      keyboard
      title={"MAKE SPACE\nTO SWITCH OFF."}
      subtitle="Quiet-hours preference · Asia/Kolkata"
      footer={
        <PrimaryAction
          label="Save quiet hours"
          disabled={busy}
          onPress={save}
        />
      }
    >
      <SettingsBanner
        art="clock"
        title="Your time, your pace."
        copy="Set a schedule that leaves room for rest."
        color={c.yellow}
      />
      <SettingsToggle
        art="bell"
        label="Enable quiet hours"
        value={draft.enabled}
        onChange={(v) => setDraft({ ...draft, enabled: v })}
      />
      <Text style={s.bold}>Start time · HH:MM</Text>
      <TextInput
        ref={input}
        accessibilityLabel="Quiet hours start time"
        aria-invalid={!!error}
        aria-describedby={error ? "quiet-hours-error" : undefined}
        value={draft.start}
        onChangeText={(v) => setDraft({ ...draft, start: v })}
        style={s.input}
        maxLength={5}
        placeholder="22:00"
      />
      <Text style={[s.bold, { marginTop: 16 }]}>End time · HH:MM</Text>
      <TextInput
        accessibilityLabel="Quiet hours end time"
        value={draft.end}
        onChangeText={(v) => setDraft({ ...draft, end: v })}
        style={s.input}
        maxLength={5}
        placeholder="07:00"
      />
      <Heading>Days</Heading>
      <View style={s.wrap}>
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day, i) => (
          <Action
            key={day}
            label={`Quiet hours ${day}`}
            selected={draft.days.includes(i)}
            onPress={() =>
              setDraft({
                ...draft,
                days: draft.days.includes(i)
                  ? draft.days.filter((x) => x !== i)
                  : [...draft.days, i],
              })
            }
            style={[
              s.option,
              draft.days.includes(i) && { backgroundColor: c.yellow },
            ]}
          >
            <Text style={s.bold}>{day}</Text>
          </Action>
        ))}
      </View>
      {error && (
        <Text
          nativeID="quiet-hours-error"
          accessibilityRole="alert"
          style={s.error}
        >
          {error}
        </Text>
      )}
      <Info>
        Overnight schedules are supported. This stores your schedule; it does
        not schedule notifications in this prototype.
      </Info>
      {guard}
    </SettingsFrame>
  );
}
export function SettingsLabScreen({ navigation }: any) {
  return (
    <SettingsFrame
      navigation={navigation}
      title={"DISCOVER\nDEEPER YOU."}
      subtitle="Your personality, in your own words."
    >
      <SettingsBanner
        art="flask"
        title="Keep evolving!"
        copy="Your vibe is unique and always growing."
        color={c.yellow}
      />
      {[
        ["Vibe DNA", "Your personality web", "DNAOverview", "flask"],
        ["Vibe Traits", "Your own self-descriptions", "EditDNA", "clipboard"],
        ["Strengths", "What you relate to most", "strengths", "shield"],
        ["Growth Areas", "Optional ideas to explore", "growth", "leaf"],
        ["Insights", "Your exploration at a glance", "insights", "flask"],
      ].map(([label, detail, route, art]) => (
        <SettingsRow
          key={label}
          art={art as any}
          label={label}
          detail={detail}
          onPress={() =>
            ["strengths", "growth", "insights"].includes(route)
              ? navigation.navigate("SettingsInsights", { section: route })
              : navigation.navigate(route)
          }
        />
      ))}
      <SettingsRow
        art="clipboard"
        label="View retake history"
        onPress={() => navigation.navigate("SettingsRetake")}
      />
      <Info>
        Traits are self-described. This is not a psychological assessment.
      </Info>
    </SettingsFrame>
  );
}
export function SettingsInsightsScreen({ navigation, route }: any) {
  const { ratings } = useDNADetails(),
    { data } = useLab();
  const section = route.params?.section || "insights";
  const selected = qualities.filter(
    (q) =>
      ratings[q] !== undefined &&
      (section === "strengths"
        ? ratings[q]! >= 3
        : section === "growth"
          ? ratings[q]! < 3
          : true),
  );
  return (
    <SettingsFrame
      navigation={navigation}
      title={
        section === "strengths"
          ? "YOUR OWN\nSUPERPOWERS."
          : section === "growth"
            ? "ROOM\nTO EXPLORE."
            : "YOUR VIBE\nAT A GLANCE."
      }
    >
      <SettingsBanner
        art={section === "growth" ? "leaf" : "flask"}
        title={section === "growth" ? "Small steps count." : "Know your vibe."}
        copy="A reflection of what you chose, in your own words."
        color={c.mint}
      />
      {selected.length ? (
        selected.map((q) => (
          <View key={q} style={s.card}>
            <Text style={s.title}>{q}</Text>
            <Text style={s.body}>{ratingLabels[ratings[q]!]}</Text>
            {section === "growth" && (
              <Text style={s.small}>
                If you want to explore this, try one small activity this week.
                You don’t need to change yourself to fit a label.
              </Text>
            )}
          </View>
        ))
      ) : (
        <Info>
          Add optional self-descriptions to personalise this page. Nothing is
          inferred from missing answers.
        </Info>
      )}
      {section === "insights" &&
        categories.map((cat) => (
          <View key={cat.id} style={s.card}>
            <Text style={s.bold}>{cat.title}</Text>
            <Text style={s.body}>
              {data[cat.id]?.tags.length || 0} category interests ·{" "}
              {
                Object.values(data[cat.id]?.answers || {}).filter(Boolean)
                  .length
              }
              /3 questions answered
            </Text>
          </View>
        ))}
      <PrimaryAction
        label="Edit my self-descriptions"
        onPress={() => navigation.navigate("EditDNA")}
      />
    </SettingsFrame>
  );
}
export function SettingsRetakeScreen({ navigation }: any) {
  const { history, retake, data } = useLab();
  const [category, setCategory] = useState(categories[0].id),
    [confirm, setConfirm] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const start = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await retake(category);
      setConfirm(false);
      navigation.navigate("Questions", { id: category });
    } catch {
      setError(
        "Could not start the retake. Your current answers are unchanged. Try again.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <SettingsFrame
      navigation={navigation}
      title={"NEW DAY.\nNEW PERSPECTIVE."}
      subtitle="Retake a sample category."
      footer={
        <PrimaryAction
          label="Start test again"
          disabled={busy}
          onPress={() => setConfirm(true)}
        />
      }
    >
      <SettingsBanner
        art="clipboard"
        title="Ready for a new vibe journey?"
        copy="Revisit your choices and see what has changed."
        color="#F8D1C5"
      />
      <Heading>About this test</Heading>
      <Info>
        Choose one category with 3 sample questions. Your previous choices are
        archived locally before the new round starts. Interests and
        self-descriptions stay saved.
      </Info>
      <Heading>Choose a category</Heading>
      <View style={s.wrap}>
        {categories.map((x) => (
          <Action
            key={x.id}
            label={`Retake ${x.title}`}
            selected={category === x.id}
            onPress={() => setCategory(x.id)}
            style={[
              s.option,
              category === x.id && { backgroundColor: c.yellow },
            ]}
          >
            <Text style={s.bold}>{x.title}</Text>
          </Action>
        ))}
      </View>
      <Text style={s.small}>
        {Object.values(data[category]?.answers || {}).filter(Boolean).length}/3
        current questions answered.
      </Text>
      <Heading>Previous rounds</Heading>
      {history.length ? (
        history.slice(0, 5).map((h) => (
          <View key={h.id} style={s.card}>
            <Text style={s.bold}>
              {categories.find((x) => x.id === h.category)?.title}
            </Text>
            <Text style={s.small}>
              {new Intl.DateTimeFormat("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Asia/Kolkata",
              }).format(h.time)}
            </Text>
            {Object.entries(h.entry.answers).map(([id, value]) => (
              <Text key={id} style={s.body}>
                {
                  categories
                    .find((x) => x.id === h.category)
                    ?.questions.find((q) => q.id === id)?.prompt
                }
                : {value || "Skipped"}
              </Text>
            ))}
          </View>
        ))
      ) : (
        <Text style={s.body}>
          Previous choices appear here after your first retake.
        </Text>
      )}
      <Sheet
        visible={confirm}
        title="Retake this category?"
        onClose={() => !busy && setConfirm(false)}
      >
        <Text style={s.body}>
          Archive your current{" "}
          {categories.find((x) => x.id === category)?.title} choices, then start
          three new sample questions. The latest 20 archived rounds are kept
          locally.
        </Text>
        <PrimaryAction
          label="Keep current answers"
          onPress={() => setConfirm(false)}
        />
        <PrimaryAction
          label="Archive and start retake"
          disabled={busy}
          onPress={start}
        />
        {error && (
          <Text accessibilityRole="alert" style={s.error}>
            {error}
          </Text>
        )}
      </Sheet>
    </SettingsFrame>
  );
}
export function SettingsTribesScreen({ navigation, route }: any) {
  const { prefs, update } = useSettings(),
    { plans } = useTribes();
  const auth = useFirebaseSession();
  const id = route.params?.id;
  const tribe = tribes.find((t) => t.id === id);
  if (auth.mode !== "preview") return (
    <SettingsFrame navigation={navigation} title="TRIBE MEMBERSHIP." subtitle="College-scoped community access.">
      <SettingsBanner art="people" title="Tribe preferences aren’t connected." copy={auth.mode === "development" ? "The trusted Tribe service is unavailable in this build. Sample memberships and conversations are not substituted." : "Use the Tribes tab to browse or manage your college’s connected Tribes. Conversations and local preview preferences are unavailable here."} />
      <PrimaryAction label="Browse college Tribes" onPress={() => navigateStudentRoute(navigation, "Tribes")} />
    </SettingsFrame>
  );
  return (
    <SettingsFrame
      navigation={navigation}
      title={tribe ? "YOUR TRIBE.\nYOUR SPACE." : "FIND YOUR\nTRIBE BALANCE."}
      subtitle={tribe?.title || "Room preferences and community controls."}
    >
      <SettingsBanner
        art="people"
        title={tribe?.title || "Tribe power."}
        copy={tribe?.line || "Choose the updates you want from each room."}
      />
      {tribe ? (
        <>
          <TribeEntrance>
            <View style={s.card}>
              <TribeDoodle id={tribe.id} size={72} />
              <Text style={s.title}>{tribe.title}</Text>
              <Text style={s.body}>{tribe.pin}</Text>
              <Text style={s.small}>
                {plans.filter((p) => p.tribe === id && p.joined).length} joined
                local plans
              </Text>
            </View>
          </TribeEntrance>
          {[
            ["announcements", "Tribe Announcements"],
            ["updates", "New posts & updates"],
            ["muted", "Mute this Tribe"],
          ].map(([key, label]) => (
            <SettingsToggle
              key={key}
              art="bell"
              label={label}
              detail="Saved notification preference"
              value={prefs.tribeNotifications[id][key as "announcements"]}
              onChange={(v) =>
                update((p) => ({
                  ...p,
                  tribeNotifications: {
                    ...p.tribeNotifications,
                    [id]: { ...p.tribeNotifications[id], [key]: v },
                  },
                }))
              }
            />
          ))}
          <Heading>Community controls</Heading>
          {["Who can join", "Approvals", "Tribe privacy", "Manage members"].map(
            (label) => (
              <SettingsRow
                key={label}
                art="shield"
                label={label}
                detail="Authorised tribe admin required"
                onPress={() =>
                  navigation.navigate("SettingsInfo", { topic: "admin" })
                }
              />
            ),
          )}
          <PrimaryAction
            label="Open this Tribe room"
            onPress={() =>
              navigateStudentRoute(navigation, "TribeRoom", { id })
            }
          />
        </>
      ) : (
        tribes.map((x) => (
          <SettingsRow
            key={x.id}
            art="people"
            label={`Settings for ${x.title}`}
            detail={
              prefs.tribeNotifications[x.id].muted
                ? "Muted preference"
                : "Room updates preference"
            }
            onPress={() => navigation.push("SettingsTribes", { id: x.id })}
          />
        ))
      )}
    </SettingsFrame>
  );
}
export function SettingsSafetyScreen({ navigation, route }: any) {
  const { prefs, busy, update } = useSettings();
  const auth = useFirebaseSession();
  const [tab, setTab] = useState(route.params?.tab || "Blocked"),
    [word, setWord] = useState(""),
    [error, setError] = useState(""),
    [pending, setPending] = useState<string | null>(null);
  const [remoteBlocked, setRemoteBlocked] = useState<BlockedStudent[]>([]);
  const [remoteBusy, setRemoteBusy] = useState(false);
  const [remoteError, setRemoteError] = useState("");
  const [pendingRemote, setPendingRemote] = useState<string | null>(null);
  const remoteRequest = useRef(0);
  const input = useRef<TextInput>(null);
  const loadRemoteBlocked = useCallback(async () => {
    const requestId = ++remoteRequest.current;
    if (auth.mode !== "emulator" || auth.phase !== "approved" || auth.membership?.role !== "student" || !auth.selectedCollegeId) {
      setRemoteBlocked([]);
      setRemoteError(auth.mode === "development" ? "The trusted blocking service is not deployed for this environment. Preview accounts are not substituted." : "Approved student access is required to manage blocked students.");
      setRemoteBusy(false);
      return;
    }
    setRemoteBlocked([]);
    setRemoteBusy(true);
    setRemoteError("");
    try {
      const result = await listBlockedStudents(auth.selectedCollegeId);
      if (requestId === remoteRequest.current) setRemoteBlocked(result.blocked);
    } catch (cause) {
      if (requestId === remoteRequest.current) {
        setRemoteBlocked([]);
        setRemoteError(cause instanceof Error ? cause.message : "Blocked students could not load. Retry.");
      }
    } finally {
      if (requestId === remoteRequest.current) setRemoteBusy(false);
    }
  }, [auth.mode, auth.phase, auth.membership?.role, auth.selectedCollegeId, auth.session?.uid]);
  useFocusEffect(useCallback(() => {
    if (tab === "Blocked" && auth.mode !== "preview") void loadRemoteBlocked();
    return () => { remoteRequest.current += 1; };
  }, [tab, auth.mode, loadRemoteBlocked]));
  const add = async () => {
    const w = word.trim();
    if (
      w.length < 2 ||
      w.length > 30 ||
      prefs.hiddenWords.some((v) => v.toLowerCase() === w.toLowerCase()) ||
      prefs.hiddenWords.length >= 20
    ) {
      setError(
        "Use a new word or phrase with 2–30 characters. Maximum 20 filters.",
      );
      input.current?.focus();
      return;
    }
    if (await update((p) => ({ ...p, hiddenWords: [...p.hiddenWords, w] }))) {
      setWord("");
      setError("");
    }
  };
  return (
    <SettingsFrame
      navigation={navigation}
      keyboard
      title={"YOUR SPACE.\nYOUR BOUNDARIES."}
      subtitle={auth.mode === "preview" ? "Sample safety controls." : "Manage your private student safety choices."}
    >
      <SettingsBanner
        art="shield"
        title="Protect your peace."
        copy="Decide what belongs in your feed."
        color={c.mint}
      />
      <View style={s.wrap}>
        {["Blocked", "Muted", "Hidden words"].map((x) => (
          <Action
            key={x}
            label={`Safety ${x}`}
            selected={tab === x}
            onPress={() => setTab(x)}
            style={[s.option, tab === x && { backgroundColor: c.yellow }]}
          >
            <Text style={s.small}>{x}</Text>
          </Action>
        ))}
      </View>
      {tab === "Blocked" && auth.mode === "emulator" ? (
        <>
          <Info>Blocks are private to your account. Either direction stops connection requests and peer shared-answer access. Unblocking does not restore a connection or old sharing consent.</Info>
          {remoteBusy ? <Text accessibilityLiveRegion="polite" style={s.body}>Loading your blocked students…</Text> : null}
          {remoteError ? <><Text accessibilityRole="alert" style={s.error}>{remoteError}</Text><PrimaryAction label="Retry blocked students" onPress={() => void loadRemoteBlocked()} /></> : null}
          {!remoteBusy && !remoteError && remoteBlocked.length === 0 ? <Text style={s.body}>You have not blocked any students.</Text> : null}
          {remoteBlocked.map((item) => {
            const name = item.student?.displayName ?? "Unavailable student";
            return <View key={item.uid} style={s.card}>
              {item.student ? <View style={s.row}><StudentAvatar variant={item.student.avatar.replace("preset-", "") as any} size={52} /><View style={{ flex: 1 }}><Text style={s.bold}>{name}</Text><Text style={s.small}>@{item.student.username}</Text></View></View> : <Text style={s.bold}>{name}</Text>}
              <PrimaryAction label={`Unblock ${name}`} disabled={remoteBusy} onPress={() => setPendingRemote(item.uid)} />
            </View>;
          })}
        </>
      ) : tab === "Blocked" && auth.mode === "development" ? (
        <Info>The trusted blocking service is unavailable in this environment. Sample accounts are not substituted.</Info>
      ) : tab === "Hidden words" ? (
        <>
          <SettingsToggle
            art="eye"
            label="Apply custom hidden words"
            detail="Conceals matching sample peer messages in Tribe rooms"
            value={prefs.filterWords}
            onChange={(v) => update((p) => ({ ...p, filterWords: v }))}
          />
          <Text style={s.bold}>
            Add word or phrase · {prefs.hiddenWords.length}/20
          </Text>
          <TextInput
            ref={input}
            accessibilityLabel="Custom hidden word"
            aria-invalid={!!error}
            aria-describedby={error ? "hidden-word-error" : undefined}
            value={word}
            onChangeText={setWord}
            maxLength={30}
            placeholder="A word you want to avoid…"
            style={s.input}
          />
          {error && (
            <Text
              nativeID="hidden-word-error"
              accessibilityRole="alert"
              style={s.error}
            >
              {error}
            </Text>
          )}
          <PrimaryAction
            label="Add hidden word"
            disabled={busy}
            onPress={add}
          />
          {prefs.hiddenWords.length ? (
            prefs.hiddenWords.map((w) => (
              <SettingsRow
                key={w}
                art="trash"
                label={`Remove hidden word ${w}`}
                onPress={() =>
                  update((p) => ({
                    ...p,
                    hiddenWords: p.hiddenWords.filter((v) => v !== w),
                  }))
                }
              />
            ))
          ) : (
            <Text style={s.body}>
              No custom words yet. Add a word to try the local filter.
            </Text>
          )}
          <Info>
            This is a simple local phrase filter, not automated moderation. Your
            own messages remain visible.
          </Info>
        </>
      ) : (
        <>
          <Info>
            {tab === "Blocked"
              ? "Blocking hides a sample student from discovery and their sample messages from Tribe rooms, and disables local request actions. Existing saved connections are preserved."
              : "Muted accounts are saved notification preferences. There is no live notification service yet."}
          </Info>
          {students.map((x) => {
            const key = tab === "Blocked" ? "blocked" : "muted";
            const selected = prefs[key].includes(x.id);
            return (
              <View key={x.id} style={s.card}>
                <View style={s.row}>
                  <StudentAvatar variant={x.avatar} size={52} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.bold}>{x.name}</Text>
                    <Text style={s.small}>
                      {selected ? tab + " in preview" : "Sample account"}
                    </Text>
                  </View>
                </View>
                <PrimaryAction
                  label={`${selected ? (tab === "Blocked" ? "Unblock" : "Unmute") : tab === "Blocked" ? "Block" : "Mute"} ${x.name}`}
                  disabled={busy}
                  onPress={() =>
                    tab === "Blocked" && !selected
                      ? setPending(x.id)
                      : update((p) => ({
                          ...p,
                          [key]: selected
                            ? p[key].filter((v) => v !== x.id)
                            : [...p[key], x.id],
                        }))
                  }
                />
              </View>
            );
          })}
        </>
      )}
      <Sheet
        visible={!!pending}
        title="Block this sample account?"
        onClose={() => !busy && setPending(null)}
      >
        <Text style={s.body}>
          Hide {students.find((x) => x.id === pending)?.name} from preview
          discovery and peer messages. No one is notified. You can unblock
          later.
        </Text>
        <PrimaryAction
          label="Keep account visible"
          onPress={() => setPending(null)}
        />
        <PrimaryAction
          label="Confirm sample block"
          disabled={busy}
          onPress={async () => {
            if (
              pending &&
              (await update((p) => ({
                ...p,
                blocked: [...p.blocked, pending],
              })))
            )
              setPending(null);
          }}
        />
      </Sheet>
      <Sheet visible={!!pendingRemote} title="Unblock this student?" onClose={() => !remoteBusy && setPendingRemote(null)}>
        <Text style={s.body}>They may appear in Discover again if eligible. Any connection or DNA sharing must be started again separately.</Text>
        <PrimaryAction label="Keep blocked" disabled={remoteBusy} onPress={() => setPendingRemote(null)} />
        <PrimaryAction label={remoteError ? "Retry unblock" : "Confirm unblock"} disabled={remoteBusy} onPress={async () => {
          const targetUid = pendingRemote;
          if (!targetUid || !auth.selectedCollegeId) return;
          setRemoteBusy(true); setRemoteError("");
          try { await unblockStudent(auth.selectedCollegeId, targetUid); setPendingRemote(null); await loadRemoteBlocked(); }
          catch (cause) { setRemoteError(cause instanceof Error ? cause.message : "Could not unblock this student. Retry."); }
          finally { setRemoteBusy(false); }
        }} />
      </Sheet>
    </SettingsFrame>
  );
}
export function SettingsAccountScreen({ navigation }: any) {
  const auth = useFirebaseSession();
  const { profile } = useProfileSnapshot();
  return (
    <SettingsFrame
      navigation={navigation}
      title={"YOUR IDENTITY.\nYOUR CONTROL."}
    >
      <SettingsBanner
        art="lock"
        title="Secure & safe."
        copy="Manage who you are and how you sign in."
        color={c.yellow}
      />
      <View style={s.card}>
        <Avatar variant={profile.avatar} size={76} />
        <Text style={s.title}>{auth.session?.displayName || profile.name}</Text>
        <Text style={s.body}>{auth.session?.email || profile.headline}</Text>
        <Text style={s.small}>{auth.session ? `Firebase account · email ${auth.session.firebaseEmailVerified ? "verified" : "not verified"}` : "Local profile · no signed-in account"}</Text>
      </View>
      <SettingsRow
        art="clipboard"
        label="Edit profile"
        detail="Name, bio and illustrated avatar"
        onPress={() => navigation.navigate("Profile", { editProfile: true })}
      />
      <SettingsRow
        art="people"
        label="College & verification"
        detail={auth.membership ? `${auth.membership.collegeId} · ${auth.membership.status}` : "No server-issued college membership"}
        onPress={() =>
          navigation.navigate("SettingsInfo", { topic: "profile" })
        }
      />
      {[
        ["Password & login", "security"],
        ["Two-factor authentication", "twofactor"],
        ["Devices & sessions", "devices"],
      ].map(([label, topic]) => (
        <SettingsRow
          key={label}
          art="shield"
          label={label}
          detail="Account connection required"
          onPress={() => navigation.navigate("SettingsInfo", { topic })}
        />
      ))}
      <SettingsRow
        art="download"
        label="Export my local data"
        onPress={() => navigation.navigate("SettingsData")}
      />
      <SettingsRow
        art="trash"
        label="Delete account"
        detail="Review the planned deletion flow"
        onPress={() =>
          navigation.navigate("SettingsInfo", { topic: "deletion" })
        }
      />
    </SettingsFrame>
  );
}
export function SettingsAppearanceScreen({ navigation }: any) {
  const { pauseMotion, setPauseMotion, systemReduced } = useLab(),
    { prefs, update } = useSettings();
  const [size, setSize] = useState(1);
  return (
    <SettingsFrame
      navigation={navigation}
      title={"SAME DOODLES.\nYOUR OWN PACE."}
    >
      <SettingsBanner
        art="screen"
        title="Keep the charm."
        copy="Make the experience comfortable for you."
      />
      <Heading>Theme</Heading>
      <View style={s.card}>
        <View style={s.wrap}>
          {[c.paper, c.yellow, c.lavender, c.mint].map((color) => (
            <View
              key={color}
              style={{
                width: 44,
                height: 44,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: c.ink,
                backgroundColor: color,
              }}
            />
          ))}
        </View>
        <Text style={s.bold}>Cream & Doodles · current theme</Text>
        <Text style={s.body}>
          Doodles stay visible even when you pause their animation.
        </Text>
      </View>
      <Heading>Accessibility</Heading>
      <SettingsToggle
        art="gear"
        label="Pause decorative motion"
        detail="Shared across the app for this session"
        value={pauseMotion}
        onChange={setPauseMotion}
      />
      {systemReduced && (
        <Info>
          Your device’s reduced-motion setting is active and takes priority.
        </Info>
      )}
      <Text style={s.body}>
        Text follows the device’s font scaling on native platforms. Buttons have
        labels, visible focus and touch targets.
      </Text>
      <Heading>Text-size preview</Heading>
      <View style={s.wrap}>
        {[
          ["Standard", 1],
          ["Larger", 1.2],
          ["Largest", 1.4],
        ].map(([label, value]) => (
          <Action
            key={label}
            label={`Preview ${label} text`}
            selected={size === value}
            onPress={() => setSize(Number(value))}
            style={[s.option, size === value && { backgroundColor: c.yellow }]}
          >
            <Text style={s.small}>{label}</Text>
          </Action>
        ))}
      </View>
      <View style={s.card}>
        <Text style={[s.body, { fontSize: 14 * size, lineHeight: 22 * size }]}>
          Your vibe is unique. Keep it comfortable, keep it you.
        </Text>
        <Text style={s.small}>
          This example previews text size; it does not override your device
          settings.
        </Text>
      </View>
      <Heading>Media preferences</Heading>
      <SettingsToggle
        art="screen"
        label="Autoplay videos"
        detail="Preference for future media features"
        value={prefs.autoplay}
        onChange={(v) => update((p) => ({ ...p, autoplay: v }))}
      />
      <SettingsRow
        art="clipboard"
        label="Language"
        detail="English · Hindi and Marathi are planned"
        onPress={() => navigation.navigate("SettingsAbout")}
      />
    </SettingsFrame>
  );
}
export function SettingsWellbeingScreen({ navigation }: any) {
  const { prefs, update, busy } = useSettings();
  return (
    <SettingsFrame
      navigation={navigation}
      title={"GOOD VIBES.\nBETTER BALANCE."}
    >
      <SettingsBanner
        art="leaf"
        title="Take a little breather."
        copy="Keep room for your life beyond the screen."
        color={c.mint}
      />
      <SettingsRow
        art="clock"
        label="Quiet-hours schedule"
        detail={
          prefs.quiet.enabled
            ? `${prefs.quiet.start}–${prefs.quiet.end}`
            : "Off"
        }
        onPress={() => navigation.navigate("SettingsQuiet")}
      />
      <Heading>Break-reminder preference</Heading>
      <View style={s.wrap}>
        {[0, 15, 30, 60].map((n) => (
          <Action
            key={n}
            label={`Break reminder ${n === 0 ? "off" : n + " minutes"}`}
            selected={prefs.reminder === n}
            disabled={busy}
            onPress={() => update((p) => ({ ...p, reminder: n }))}
            style={[
              s.option,
              prefs.reminder === n && { backgroundColor: c.yellow },
            ]}
          >
            <Text style={s.bold}>{n === 0 ? "Off" : `${n} min`}</Text>
          </Action>
        ))}
      </View>
      <Info>
        Reminder preferences save locally. Usage tracking and reminder delivery
        are not connected.
      </Info>
      <View style={s.card}>
        <SettingsSticker name="leaf" size={60} />
        <Text style={s.title}>A small reset.</Text>
        <Text style={s.body}>
          Look away from the screen, stretch, have some water or check in with
          someone around you.
        </Text>
      </View>
    </SettingsFrame>
  );
}
export function SettingsDataScreen({ navigation }: any) {
  const { prefs, update } = useSettings();
  const [records, setRecords] = useState<Record<string, string | null>>({}),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [status, setStatus] = useState(""),
    [confirm, setConfirm] = useState(false);
  const load = async () => {
    const keys = (await AsyncStorage.getAllKeys()).filter((k) =>
      k.startsWith("vibecheck."),
    );
    const pairs = await AsyncStorage.multiGet(keys);
    const result = Object.fromEntries(pairs);
    setRecords(result);
    return result;
  };
  useFocusEffect(
    React.useCallback(() => {
      let alive = true;
      const read = async () => {
        try {
          const keys = (await AsyncStorage.getAllKeys()).filter((k) =>
            k.startsWith("vibecheck."),
          );
          const pairs = await AsyncStorage.multiGet(keys);
          if (alive) setRecords(Object.fromEntries(pairs));
        } catch {
          if (alive)
            setError("Could not read local data. Try the export again.");
        }
      };
      read();
      return () => {
        alive = false;
      };
    }, []),
  );
  const exportData = async () => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await load();
      const body = JSON.stringify(
        {
          app: "VibeCheck",
          kind: "Local preview export",
          exportedAt: new Date().toISOString(),
          records: Object.fromEntries(
            Object.entries(result).map(([k, v]) => {
              try {
                return [k, v ? JSON.parse(v) : null];
              } catch {
                return [k, v];
              }
            }),
          ),
        },
        null,
        2,
      );
      if (Platform.OS === "web") {
        const blob = new Blob([body], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "VibeCheck_Local_Preview_Data.json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else
        await Share.share({
          message: body,
          title: "VibeCheck local preview data",
        });
      setConfirm(false);
      setStatus(
        Platform.OS === "web"
          ? "Your local preview export was downloaded."
          : "The device share sheet was opened.",
      );
    } catch {
      setError("Could not export local data. Nothing was removed. Try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <SettingsFrame navigation={navigation} title={"YOUR DATA.\nYOUR SAY."}>
      <SettingsBanner
        art="storage"
        title="Know what you keep."
        copy="Review the data saved on this device."
        color={c.yellow}
      />
      <View style={s.card}>
        <Text style={s.title}>{Object.keys(records).length} local records</Text>
        <Text style={s.body}>
          Profile, interests, DNA, sample connections, Tribe plans, duels and
          preferences may be included.
        </Text>
        <Text style={s.small}>
          No media cache or server data package is present in this build.
        </Text>
      </View>
      <SettingsRow
        art="download"
        label="Export local preview data"
        detail="JSON file · includes your local messages and profile"
        onPress={() => setConfirm(true)}
      />
      <SettingsToggle
        art="storage"
        label="Data saver"
        detail="Preference for future media loading"
        value={prefs.dataSaver}
        onChange={(v) => update((p) => ({ ...p, dataSaver: v }))}
      />
      <SettingsRow
        art="shield"
        label="Device permissions"
        detail="Photos, camera, location and notifications"
        onPress={() => navigation.navigate("SettingsPermissions")}
      />
      <SettingsRow
        art="eye"
        label="Privacy policy"
        onPress={() =>
          navigation.navigate("SettingsInfo", { topic: "privacyPolicy" })
        }
      />
      <Info>
        No analytics or advertising service is connected to this prototype. A
        production data policy and account export service are still needed.
      </Info>
      {error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      <Text accessibilityLiveRegion="polite" style={s.small}>
        {status}
      </Text>
      <Sheet
        visible={confirm}
        title="Export your local data?"
        onClose={() => !busy && setConfirm(false)}
      >
        <Text style={s.body}>
          This includes saved profile details and local messages. Keep the
          export private or share it only with someone you choose. No account
          data is requested from a server.
        </Text>
        <PrimaryAction
          label="Keep data on this device"
          onPress={() => setConfirm(false)}
        />
        <PrimaryAction
          label="Download local data export"
          disabled={busy}
          onPress={exportData}
        />
        {error && (
          <Text accessibilityRole="alert" style={s.error}>
            {error}
          </Text>
        )}
      </Sheet>
    </SettingsFrame>
  );
}
export function SettingsPermissionsScreen({ navigation }: any) {
  const [status, setStatus] = useState("");
  const open = async () => {
    if (Platform.OS === "web") {
      setStatus(
        "Use your browser’s site-permission controls. This preview has not requested camera, location or notification access.",
      );
      return;
    }
    try {
      await Linking.openSettings();
    } catch {
      setStatus(
        "Could not open device settings. Open your device’s Settings app and find VibeCheck.",
      );
    }
  };
  return (
    <SettingsFrame navigation={navigation} title={"ONLY WHAT\nYOU CHOOSE."}>
      <SettingsBanner
        art="shield"
        title="Permissions with purpose."
        copy="Ask when needed. Explain why."
        color={c.mint}
      />
      {helpTopics.permissions.body.map((t) => (
        <Text key={t} style={[s.body, { marginBottom: 18 }]}>
          {t}
        </Text>
      ))}
      <PrimaryAction label="Open device permission settings" onPress={open} />
      <Text accessibilityLiveRegion="polite" style={s.body}>
        {status}
      </Text>
    </SettingsFrame>
  );
}
export function SettingsSupportScreen({ navigation }: any) {
  return (
    <SettingsFrame navigation={navigation} title={"HEY. WE’VE\nGOT YOUR BACK."}>
      <SettingsBanner
        art="headset"
        character
        title="Need a little help?"
        copy="Find answers and save an issue draft."
        color={c.mint}
      />
      <Heading>Help topics</Heading>
      {["start", "profile", "tribes", "vibe", "tools"].map((topic) => (
        <SettingsRow
          key={topic}
          art={helpTopics[topic].art}
          label={helpTopics[topic].title}
          onPress={() => navigation.navigate("SettingsInfo", { topic })}
        />
      ))}
      <Heading>Still need help?</Heading>
      <SettingsRow
        art="headset"
        label="Chat with us"
        detail="Live support not connected"
        onPress={() =>
          navigation.navigate("SettingsInfo", { topic: "supportChat" })
        }
      />
      <SettingsRow
        art="headset"
        label="Email us"
        detail="Verified contact channel to be supplied"
        onPress={() =>
          navigation.navigate("SettingsInfo", { topic: "supportEmail" })
        }
      />
      <SettingsRow
        art="clipboard"
        label="Report an issue or share feedback"
        detail="Save a local draft; nothing is sent"
        onPress={() => navigation.navigate("SettingsFeedback")}
      />
    </SettingsFrame>
  );
}
export function SettingsFeedbackScreen({ navigation }: any) {
  const { announce } = useSettings();
  const [kind, setKind] = useState("Bug"),
    [text, setText] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  const input = useRef<TextInput>(null);
  const guard = useDraftGuard(!!text.trim() && !saved, navigation);
  useEffect(() => {
    if (saved) navigation.goBack();
  }, [saved, navigation]);
  const submit = async () => {
    if (busy) return;
    if (text.trim().length < 10) {
      setError("Add at least 10 characters so the issue is clear.");
      input.current?.focus();
      return;
    }
    setBusy(true);
    setError("");
    try {
      await AsyncStorage.setItem(
        "vibecheck.feedback-draft.v1",
        JSON.stringify({
          version: 1,
          kind,
          text: text.trim(),
          time: Date.now(),
        }),
      );
      announce("Feedback draft saved on this device. Nothing was sent.");
      setSaved(true);
    } catch {
      setError(
        "Could not save your feedback draft. Your text is still here. Try again.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <SettingsFrame
      navigation={navigation}
      keyboard
      title={"HELP US\nMAKE IT BETTER."}
      footer={
        <PrimaryAction
          label="Save feedback draft"
          disabled={busy}
          onPress={submit}
        />
      }
    >
      <SettingsBanner
        art="clipboard"
        title="Small feedback. Big help."
        copy="Describe what you noticed. No password or private information, please."
        color={c.yellow}
      />
      <View style={s.wrap}>
        {["Bug", "Suggestion", "Safety concern"].map((x) => (
          <Action
            key={x}
            label={`Feedback ${x}`}
            selected={kind === x}
            onPress={() => setKind(x)}
            style={[s.option, kind === x && { backgroundColor: c.lavender }]}
          >
            <Text style={s.bold}>{x}</Text>
          </Action>
        ))}
      </View>
      <Text style={s.bold}>What happened? · {text.length}/500</Text>
      <TextInput
        ref={input}
        accessibilityLabel="Feedback details"
        aria-invalid={!!error}
        aria-describedby={error ? "feedback-error" : undefined}
        value={text}
        onChangeText={setText}
        maxLength={500}
        multiline
        style={[s.input, { minHeight: 180, textAlignVertical: "top" }]}
        placeholder="What were you doing? What did you expect?"
      />
      {error && (
        <Text
          nativeID="feedback-error"
          accessibilityRole="alert"
          style={s.error}
        >
          {error}
        </Text>
      )}
      <Info>
        This saves one draft on this device and replaces any older draft. It
        does not submit a report or contact support. For an immediate safety
        concern, seek help from someone you trust or your college support team.
      </Info>
      {guard}
    </SettingsFrame>
  );
}
export function SettingsInfoScreen({ navigation, route }: any) {
  const topic = helpTopics[route.params?.topic] || helpTopics.start;
  return (
    <SettingsFrame navigation={navigation} title={topic.title.toUpperCase()}>
      <SettingsBanner
        art={topic.art}
        title={topic.title}
        copy="Clear answers. No guessing."
        color={c.mint}
      />
      {topic.body.map((t, i) => (
        <View key={i} style={s.card}>
          <Text style={s.body}>{t}</Text>
        </View>
      ))}
      {route.params?.topic === "deletion" && (
        <Action
          label="Delete account unavailable"
          disabled
          onPress={() => {}}
          style={s.option}
        >
          <Text style={s.bold}>Delete account · requires sign-in</Text>
        </Action>
      )}
      {["supportEmail", "supportChat"].includes(route.params?.topic) && (
        <PrimaryAction
          label="Save a support draft"
          onPress={() => navigation.navigate("SettingsFeedback")}
        />
      )}
    </SettingsFrame>
  );
}
export function SettingsAboutScreen({ navigation }: any) {
  return (
    <SettingsFrame navigation={navigation} title={"BE YOU.\nVIBE TRUE."}>
      <SettingsBanner
        art="gear"
        character
        title="VibeCheck"
        copy="Find your people through the things you love."
        color={c.yellow}
      />
      <View style={s.card}>
        <Text style={s.bold}>Version 0.1.0 · UI prototype</Text>
        <Text style={s.body}>
          English · India · Android, iOS and web source
        </Text>
        <Text style={s.small}>
          Illustrated avatars and doodles are bundled vector artwork. This is a
          local preview with fictional students.
        </Text>
      </View>
      <SettingsRow
        art="shield"
        label="Read privacy policy status"
        onPress={() =>
          navigation.navigate("SettingsInfo", { topic: "privacyPolicy" })
        }
      />
      <SettingsRow
        art="clipboard"
        label="Terms & community rules"
        onPress={() => navigation.navigate("SettingsInfo", { topic: "terms" })}
      />
      <SettingsRow
        art="headset"
        label="Help & feedback"
        onPress={() => navigation.navigate("SettingsSupport")}
      />
      {__DEV__ && (
        <SettingsRow
          art="gear"
          label="Development: onboarding preview"
          detail="Only available in development builds"
          onPress={() =>
            navigation
              .getParent()
              ?.getParent()
              ?.reset({ index: 0, routes: [{ name: "EntryWelcome" }] })
          }
        />
      )}
    </SettingsFrame>
  );
}
export function SettingsDangerScreen({ navigation }: any) {
  const { prefs, busy, update } = useSettings(),
    { leaveAllPlans, plans } = useTribes();
  const [action, setAction] = useState(""),
    [error, setError] = useState(""),
    [working, setWorking] = useState(false),
    [status, setStatus] = useState("");
  const count = plans.filter((p) => p.joined).length;
  const run = async () => {
    if (working) return;
    setWorking(true);
    setError("");
    try {
      if (action === "plans") {
        await leaveAllPlans();
        setStatus("You left all joined plans in the local preview.");
      } else if (action === "search") {
        if (
          !(await update(
            (p) => ({ ...p, searches: [] }),
            "Recent settings searches cleared.",
          ))
        )
          return;
      } else if (action === "hide") {
        if (
          !(await update(
            (p) => ({ ...p, profileAudience: "Only me", discoverable: false }),
            "Hidden-profile preference saved.",
          ))
        )
          return;
      } else if (action === "reset") {
        if (
          !(await update(
            () => defaults(),
            "Settings reset. Profile, DNA and plans were preserved.",
          ))
        )
          return;
      }
      setAction("");
    } catch {
      setError(
        "Could not complete this local action. Nothing was changed. Try again.",
      );
    } finally {
      setWorking(false);
    }
  };
  const descriptions: Record<string, string> = {
    search:
      "Clear recent settings searches on this device. Search boxes in other sections are temporary and are not saved as history.",
    hide: "Set the profile-audience preference to Only me and discovery to off. This cannot hide a real online account until server privacy controls are connected.",
    plans: `Leave ${count} joined local plans. Plan posts remain available and you can join again. Tribe memberships are not tracked in this prototype.`,
    reset:
      "Reset privacy preferences, alerts, blocked/muted lists, hidden words and other settings. Blocked sample accounts become visible again. Profile, DNA, connections and plans stay saved.",
  };
  return (
    <SettingsFrame navigation={navigation} title={"PAUSE. READ.\nTHEN DECIDE."}>
      <SettingsBanner
        art="warning"
        title="Careful with these."
        copy="Review what each action actually changes."
        color="#F8D1C5"
      />
      <SettingsRow
        art="storage"
        label="Clear Search History"
        detail={`${prefs.searches.length} recent settings searches`}
        onPress={() => setAction("search")}
      />
      <SettingsRow
        art="eye"
        label="Hide Your Profile"
        detail="Audience preference only in this preview"
        onPress={() => setAction("hide")}
      />
      <SettingsRow
        art="people"
        label="Leave all Tribes"
        detail={`${count} joined plans · tribe membership needs backend`}
        onPress={() => setAction("plans")}
      />
      <SettingsRow
        art="trash"
        label="Delete Account"
        detail="Review requirements; no online account exists"
        onPress={() =>
          navigation.navigate("SettingsInfo", { topic: "deletion" })
        }
      />
      <SettingsRow
        art="gear"
        label="Reset settings preview"
        detail="Settings only; profile and activity preserved"
        onPress={() => setAction("reset")}
      />
      <Text accessibilityLiveRegion="polite" style={s.body}>
        {status}
      </Text>
      <Sheet
        visible={!!action}
        title={
          action === "search"
            ? "Clear search history?"
            : action === "hide"
              ? "Save hidden-profile preference?"
              : action === "plans"
                ? "Leave all joined plans?"
                : "Reset your settings?"
        }
        onClose={() => !working && !busy && setAction("")}
      >
        <Text style={s.body}>{descriptions[action]}</Text>
        <PrimaryAction
          label="Keep current settings"
          onPress={() => setAction("")}
        />
        <PrimaryAction
          label={
            action === "search"
              ? "Clear settings searches"
              : action === "hide"
                ? "Save hidden-profile preference"
                : action === "plans"
                  ? "Leave joined plans"
                  : "Reset local settings"
          }
          disabled={working || busy}
          onPress={run}
        />
        {error && (
          <Text accessibilityRole="alert" style={s.error}>
            {error}
          </Text>
        )}
      </Sheet>
    </SettingsFrame>
  );
}
export function SettingsLogoutScreen({ navigation }: any) {
  const auth = useFirebaseSession();
  const [error, setError] = useState("");
  if (auth.mode !== "preview") {
    return (
      <SettingsFrame navigation={navigation} title={"SIGN OUT\nOF VIBECHECK."}>
        <SettingsBanner art="exit" character title="See you soon!" copy="Your account session will end on this device." />
        <Info>{auth.session?.email || "Signed-in account"}{"\n"}Signing out does not delete your account or change college membership.</Info>
        <PrimaryAction label={auth.busy ? "Signing out…" : "Sign out"} disabled={auth.busy} onPress={() => { setError(""); auth.signOut().catch((e) => setError(e instanceof Error ? e.message : "Sign-out failed. Try again.")); }} />
        {error || auth.error ? <Text accessibilityRole="alert" style={s.small}>{error || auth.error}</Text> : null}
        <PrimaryAction label="Cancel logout" onPress={() => navigation.goBack()} />
      </SettingsFrame>
    );
  }
  return (
    <SettingsFrame
      navigation={navigation}
      title={"SEE YOU\nSOON."}
      footer={
        <PrimaryAction
          label="End preview session"
          onPress={() =>
            navigation.reset({ index: 0, routes: [{ name: "PreviewWelcome" }] })
          }
        />
      }
    >
      <SettingsBanner
        art="exit"
        character
        title="See you soon!"
        copy="Your vibe will be here when you return."
      />
      <View style={[s.card, { backgroundColor: c.yellow }]}>
        <Text style={s.title}>Leave this preview?</Text>
        <Text style={s.body}>
          This closes the preview flow. Your profile, settings and local
          activity stay saved on this device.
        </Text>
        <Text style={s.body}>
          There is no authenticated account or push-notification session to sign
          out of yet.
        </Text>
      </View>
      <PrimaryAction
        label="Cancel logout"
        onPress={() => navigation.goBack()}
      />
    </SettingsFrame>
  );
}
export function PreviewWelcomeScreen({ navigation }: any) {
  return (
    <SettingsFrame
      navigation={navigation}
      title={"YOUR VIBE\nIS STILL HERE."}
      footer={
        <PrimaryAction
          label="Resume local preview"
          onPress={() =>
            navigation.reset({ index: 0, routes: [{ name: "Profile" }] })
          }
        />
      }
    >
      <SettingsBanner
        art="exit"
        character
        title="See you soon."
        copy="Local preview ended. Your saved data is unchanged."
      />
      <Info>
        Choose Resume local preview when you want to continue. This screen is
        not an account login.
      </Info>
    </SettingsFrame>
  );
}
