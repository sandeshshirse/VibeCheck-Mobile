import { useSettings } from "../../settings/state/Settings";
import React, { useRef, useState } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { Frame } from "../../dna/screens/LabScreens";
import {
  Action,
  PrimaryAction,
  Heading,
  CircleButton,
} from "../../../shared/components/Primitives";
import { Icon, StudentAvatar } from "../../../shared/components/Artwork";
import {
  TribeDoodle,
  TribeEntrance,
} from "../../../shared/components/TribeArtwork";
import { tribes, Plan } from "../data/tribes";
import { useTribes } from "../state/Tribes";
import { useFirebaseSession } from "../../../services/firebase/FirebaseSession";
import { ConnectedTribeCreateScreen, ConnectedTribeDetailScreen, ConnectedTribesScreen } from "./ConnectedTribesScreens";
import { colors as c, fonts as f } from "../../../shared/theme/tokens";
function Note() {
  return (
    <View style={s.note}>
      <Text style={s.small}>
        SAMPLE CAMPUS · Messages and plans save on this device only.
      </Text>
    </View>
  );
}
function Status({ error, notice }: { error?: string; notice?: string }) {
  return (
    <>
      {notice && <Text style={s.small}>{notice}</Text>}
      {error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
    </>
  );
}
function PlanCard({ plan, navigation }: { plan: Plan; navigation: any }) {
  return (
    <Action
      label={`View plan: ${plan.title}`}
      onPress={() => navigation.navigate("TribePlan", { id: plan.id })}
      style={[s.card, { backgroundColor: c.mint }]}
    >
      <View style={s.row}>
        <Icon name="star" size={23} />
        <Text style={s.kicker}>
          {plan.own ? "YOUR LOCAL PLAN" : "SAMPLE PLAN"}
          {plan.joined ? " · JOINED" : ""}
        </Text>
      </View>
      <Text style={s.title}>{plan.title}</Text>
      <Text style={s.body}>{plan.when}</Text>
      <View style={s.row}>
        <Text style={[s.small, { flex: 1 }]}>{plan.place}</Text>
        <Icon name="arrow" size={20} />
      </View>
    </Action>
  );
}
export function TribesScreen({ navigation }: any) {
  const auth = useFirebaseSession();
  const { ready, notice, messages, plans } = useTribes();
  const [query, setQuery] = useState(""),
    [mine, setMine] = useState(false);
  const search = useRef<TextInput>(null);
  const list = tribes.filter(
    (t) =>
      (!mine || plans.some((p) => p.tribe === t.id && p.joined)) &&
      `${t.title} ${t.line}`.toLowerCase().includes(query.trim().toLowerCase()),
  );
  if (auth.mode !== "preview") return <ConnectedTribesScreen navigation={navigation} />;
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / TRIBES"
      title={"FIND YOUR PEOPLE.\nMAKE SOME PLANS."}
      subtitle="Six rooms. A whole campus of possibilities."
    >
      <Note />
      <Status notice={notice} />
      <TribeEntrance float>
        <View style={[s.hero, { backgroundColor: c.lavender }]}>
          <TribeDoodle id="gossip" size={95} />
          <View style={{ flex: 1, gap: 8 }}>
            <Text style={s.title}>The group chat, with a purpose.</Text>
            <Text style={s.body}>
              Talk about what you love. Turn “we should” into a plan.
            </Text>
          </View>
        </View>
      </TribeEntrance>
      <View style={s.search}>
        <Icon name="search" size={20} />
        <TextInput
          ref={search}
          accessibilityLabel="Search Tribes"
          value={query}
          onChangeText={setQuery}
          placeholder="Trips, movies, exam comeback…"
          placeholderTextColor={c.muted}
          style={s.input}
        />
        {query && (
          <CircleButton
            icon="close"
            label="Clear Tribe search"
            onPress={() => {
              setQuery("");
              search.current?.focus();
            }}
          />
        )}
      </View>
      <View style={s.row}>
        {[false, true].map((v) => (
          <Action
            key={String(v)}
            label={v ? "Tribes with my plans" : "All Tribes"}
            selected={mine === v}
            onPress={() => setMine(v)}
            style={[s.filter, mine === v && { backgroundColor: c.yellow }]}
          >
            <Text style={s.small}>{v ? "My plans" : "All Tribes"}</Text>
          </Action>
        ))}
      </View>
      <Heading aside={`${list.length} rooms`}>Pick your kind of chaos</Heading>
      {!ready ? (
        <ActivityIndicator
          accessibilityLabel="Loading Tribes"
          color={c.purple}
        />
      ) : list.length ? (
        list.map((t, i) => (
          <TribeEntrance key={t.id} index={i}>
            <Action
              label={`Open ${t.title} Tribe`}
              onPress={() => navigation.navigate("TribeRoom", { id: t.id })}
              style={[s.tribe, { backgroundColor: t.color }]}
            >
              <TribeDoodle id={t.id} size={76} />
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={s.title}>{t.title}</Text>
                <Text style={s.small}>{t.line}</Text>
                <Text style={s.kicker}>
                  {messages.filter((m) => m.tribe === t.id).length} PREVIEW
                  MESSAGES
                </Text>
              </View>
              <Icon name="arrow" size={20} />
            </Action>
          </TribeEntrance>
        ))
      ) : (
        <View style={s.card}>
          <Text style={s.title}>No rooms match that view.</Text>
          <Text style={s.body}>
            Try another topic or browse all six Tribes.
          </Text>
          <PrimaryAction
            label="Reset Tribe filters"
            onPress={() => {
              setQuery("");
              setMine(false);
            }}
          />
        </View>
      )}
      <Text style={s.small}>
        Open topic rooms for the sample campus. Personal conversations remain a
        separate feature for later.
      </Text>
    </Frame>
  );
}
export function TribeRoomScreen({ navigation, route }: any) {
  const auth = useFirebaseSession();
  const { prefs } = useSettings();
  const tribe = tribes.find((t) => t.id === route.params?.id);
  const { messages, plans, ready, notice, send, drafts, setDraft } =
    useTribes();
  const [view, setView] = useState<"conversation" | "plans">("conversation"),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [feedback, setFeedback] = useState(""),
    [shown, setShown] = useState(30);
  const lock = useRef(false),
    input = useRef<TextInput>(null);
  const key = `message-${tribe?.id}`,
    text = drafts[key] || "";
  if (auth.mode !== "preview") return <Frame navigation={navigation} brand="VIBECHECK / TRIBE" title="CONVERSATIONS AREN’T CONNECTED." subtitle="No sample messages are shown in this account."><Text style={s.body}>Tribe membership is available. Messages and plans are not implemented in this build.</Text></Frame>;
  async function post() {
    if (!tribe || lock.current || !text.trim()) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await send(tribe.id, text);
      setDraft(key, "");
      setFeedback("Message saved locally. No one was notified.");
      input.current?.focus();
    } catch {
      setError(
        "Could not save this message. Your draft is still here. Try again.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  if (!tribe)
    return (
      <Frame navigation={navigation} title="ROOM NOT FOUND.">
        <PrimaryAction
          label="Browse Tribes"
          onPress={() => navigation.popTo("Tribes")}
        />
      </Frame>
    );
  const room = messages.filter(
      (m) => m.tribe === tribe.id && !prefs.blocked.includes(m.sender),
    ),
    roomPlans = plans.filter((p) => p.tribe === tribe.id);
  return (
    <Frame
      keyboard
      navigation={navigation}
      brand="VIBECHECK / TRIBE ROOM"
      title={tribe.title.toUpperCase()}
      subtitle={tribe.line}
      footer={
        view === "conversation" ? (
          <View style={{ gap: 8 }}>
            <Text style={s.small}>Your message · {text.length}/500</Text>
            <View style={s.composer}>
              <TextInput
                ref={input}
                accessibilityLabel="Message the Tribe"
                placeholder="Add to the conversation…"
                placeholderTextColor={c.muted}
                value={text}
                onChangeText={(v) => {
                  setDraft(key, v);
                  setFeedback("");
                }}
                multiline
                maxLength={500}
                style={s.composeInput}
              />
              <Action
                label={busy ? "Saving message" : "Post local message"}
                disabled={busy || !ready || !text.trim()}
                onPress={post}
                style={s.send}
              >
                <Icon name="arrow" size={23} />
              </Action>
            </View>
          </View>
        ) : (
          <PrimaryAction
            label="Create a plan"
            disabled={!ready}
            onPress={() =>
              navigation.navigate("CreateTribePlan", { id: tribe.id })
            }
          />
        )
      }
    >
      <Note />
      <Status error={error} notice={notice} />
      {feedback && (
        <Text accessibilityLiveRegion="polite" style={s.feedback}>
          {feedback}
        </Text>
      )}
      <TribeEntrance float>
        <View style={[s.hero, { backgroundColor: tribe.color }]}>
          <TribeDoodle id={tribe.id} size={72} />
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={s.kicker}>PINNED · ROOM NOTE</Text>
            <Text style={s.body}>{tribe.pin}</Text>
          </View>
        </View>
      </TribeEntrance>
      <View style={[s.row, { marginBottom: 22 }]}>
        {(["conversation", "plans"] as const).map((v) => (
          <Action
            stretch
            key={v}
            label={v === "plans" ? "Tribe plans" : "Tribe conversation"}
            selected={view === v}
            onPress={() => setView(v)}
            style={[s.filter, view === v && { backgroundColor: c.yellow }]}
          >
            <Text style={s.small}>
              {v === "plans" ? `Plans · ${roomPlans.length}` : "Conversation"}
            </Text>
          </Action>
        ))}
      </View>
      {!ready ? (
        <ActivityIndicator color={c.purple} />
      ) : view === "plans" ? (
        <>
          <Heading>From “someday” to a plan</Heading>
          {roomPlans.length ? (
            roomPlans.map((p) => (
              <PlanCard key={p.id} plan={p} navigation={navigation} />
            ))
          ) : (
            <View style={s.card}>
              <Text style={s.body}>
                No plans yet. Be the first to suggest one.
              </Text>
            </View>
          )}
        </>
      ) : (
        <>
          {roomPlans[0] && (
            <PlanCard plan={roomPlans[0]} navigation={navigation} />
          )}
          <Heading>In the room</Heading>
          <Text style={[s.small, { marginBottom: 15 }]}>
            Fictional conversation · no live presence or read receipts
          </Text>
          {room.length > shown && (
            <PrimaryAction
              label="Load earlier messages"
              onPress={() => setShown((n) => n + 30)}
            />
          )}
          {room.slice(-shown).map((m, i) => (
            <TribeEntrance key={m.id} index={Math.min(i, 3)}>
              <View
                style={[
                  s.messageRow,
                  m.sender === "you" && { justifyContent: "flex-end" },
                ]}
              >
                {m.sender !== "you" && (
                  <StudentAvatar
                    variant={m.sender === "zoya" ? 2 : 1}
                    size={34}
                  />
                )}
                <View
                  style={[
                    s.bubble,
                    {
                      backgroundColor:
                        m.sender === "you" ? c.lavender : c.white,
                    },
                  ]}
                >
                  <Text style={s.kicker}>
                    {m.sender === "you"
                      ? "YOU · LOCAL"
                      : m.sender === "zoya"
                        ? "ZOYA · SAMPLE"
                        : "DEV · SAMPLE"}
                  </Text>
                  <Text style={s.body}>
                    {m.sender !== "you" &&
                    prefs.filterWords &&
                    prefs.hiddenWords.some((w) =>
                      m.text.toLowerCase().includes(w.toLowerCase()),
                    )
                      ? "Message hidden by your custom word filter."
                      : m.text}
                  </Text>
                  <Text style={s.small}>
                    {m.time
                      ? new Intl.DateTimeFormat("en-IN", {
                          hour: "2-digit",
                          minute: "2-digit",
                          timeZone: "Asia/Kolkata",
                        }).format(m.time)
                      : "Sample conversation"}
                  </Text>
                </View>
              </View>
            </TribeEntrance>
          ))}
          <Action
            label="Create a plan from this conversation"
            onPress={() =>
              navigation.navigate("CreateTribePlan", { id: tribe.id })
            }
            style={s.filter}
          >
            <Text style={s.body}>Turn this into a plan →</Text>
          </Action>
        </>
      )}
    </Frame>
  );
}
export function CreateTribePlanScreen({ navigation, route }: any) {
  const auth = useFirebaseSession();
  const tribe = tribes.find((t) => t.id === route.params?.id);
  const { create, drafts, setDraft, ready } = useTribes();
  const key = `plan-${tribe?.id}`;
  const value = drafts[key] || { title: "", when: "", place: "", note: "" };
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [invalid, setInvalid] = useState("");
  const refs = useRef<Record<string, TextInput | null>>({}),
    lock = useRef(false);
  if (auth.mode !== "preview") return <Frame navigation={navigation} brand="VIBECHECK / TRIBE" title="PLANS AREN’T CONNECTED." subtitle="No sample plans are shown in this account."><Text style={s.body}>Campus plans are not implemented in this build.</Text></Frame>;
  const fields = [
    ["title", "Plan title", 80, "What are we doing?"],
    ["when", "When", 100, "Example: Saturday afternoon, time to agree"],
    ["place", "Meeting place", 100, "Example: campus gate"],
    ["note", "Details (optional)", 400, "Budget, what to bring, or the vibe…"],
  ] as const;
  async function save() {
    if (!tribe || lock.current) return;
    for (const name of ["title", "when", "place"])
      if (!value[name].trim()) {
        setInvalid(name);
        setError(
          "Add a title, timing and meeting place before creating your plan.",
        );
        refs.current[name]?.focus();
        return;
      }
    lock.current = true;
    setBusy(true);
    setError("");
    setInvalid("");
    try {
      const id = await create({
        ...value,
        tribe: tribe.id,
        title: value.title.trim(),
        when: value.when.trim(),
        place: value.place.trim(),
        note: value.note.trim(),
      });
      setDraft(key, undefined);
      navigation.replace("TribePlan", { id });
    } catch {
      setError(
        "Could not save this plan. Your draft is still here. Try again.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  if (!tribe)
    return (
      <Frame navigation={navigation} title="CHOOSE A ROOM FIRST.">
        <PrimaryAction
          label="Browse Tribes"
          onPress={() => navigation.popTo("Tribes")}
        />
      </Frame>
    );
  return (
    <Frame
      keyboard
      navigation={navigation}
      brand="VIBECHECK / MAKE A PLAN"
      title={"MAKE IT HAPPEN.\nSTART SMALL."}
      subtitle={`A plan for ${tribe.title}`}
      footer={
        <PrimaryAction
          label={busy ? "Saving plan…" : "Create local plan"}
          disabled={busy || !ready}
          onPress={save}
        />
      }
    >
      <Note />
      <TribeEntrance float>
        <View style={[s.hero, { backgroundColor: tribe.color }]}>
          <TribeDoodle id={tribe.id} />
          <View style={{ flex: 1 }}>
            <Text style={s.title}>You bring the idea.</Text>
            <Text style={s.body}>
              Give your Tribe enough details to join in.
            </Text>
          </View>
        </View>
      </TribeEntrance>
      <Status error={error} />
      {fields.map(([name, label, max, placeholder]) => (
        <View key={name} style={{ marginBottom: 22, gap: 8 }}>
          <Text nativeID={`plan-label-${name}`} style={s.label}>
            {label}
          </Text>
          <TextInput
            ref={(el) => {
              refs.current[name] = el;
            }}
            accessibilityLabel={label}
            aria-labelledby={`plan-label-${name}`}
            aria-invalid={invalid === name}
            aria-describedby={invalid === name ? "plan-help" : undefined}
            value={value[name]}
            onChangeText={(v) => setDraft(key, { ...value, [name]: v })}
            placeholder={placeholder}
            placeholderTextColor={c.muted}
            maxLength={max}
            multiline={name === "note"}
            style={[
              s.field,
              name === "note" && { minHeight: 110, textAlignVertical: "top" },
              invalid === name && { borderColor: c.error, borderWidth: 2 },
            ]}
          />
        </View>
      ))}
      <Text nativeID="plan-help" style={s.small}>
        Title, timing and meeting place are required. This preview uses written
        timing, not a date picker.
      </Text>
      <View style={[s.card, { backgroundColor: c.mint, marginTop: 20 }]}>
        <Text style={s.body}>
          Your draft stays available if you go back during this session.
          Creating saves it locally; nobody receives an invitation.
        </Text>
      </View>
    </Frame>
  );
}
export function TribePlanScreen({ navigation, route }: any) {
  const auth = useFirebaseSession();
  const { plans, ready, join } = useTribes();
  const plan = plans.find((p) => p.id === route.params?.id),
    tribe = tribes.find((t) => t.id === plan?.tribe);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [feedback, setFeedback] = useState("");
  const lock = useRef(false);
  if (auth.mode !== "preview") return <Frame navigation={navigation} brand="VIBECHECK / TRIBE" title="PLANS AREN’T CONNECTED." subtitle="No sample plans are shown in this account."><Text style={s.body}>Campus plans are not implemented in this build.</Text></Frame>;
  async function toggle() {
    if (!plan || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await join(plan.id);
      setFeedback(
        plan.joined
          ? "You left this local plan."
          : "You joined this local plan. Nobody was notified.",
      );
    } catch {
      setError("Could not save your choice. Try again.");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  if (!ready)
    return (
      <Frame navigation={navigation} title="LOADING THE PLAN.">
        <ActivityIndicator color={c.purple} />
      </Frame>
    );
  if (!plan || !tribe)
    return (
      <Frame navigation={navigation} title="PLAN NOT FOUND.">
        <PrimaryAction
          label="Browse Tribes"
          onPress={() => navigation.popTo("Tribes")}
        />
      </Frame>
    );
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / TRIBE PLAN"
      title={"LESS “WE SHOULD.”\nMORE “LET’S GO.”"}
      subtitle={tribe.title}
      footer={
        <PrimaryAction
          label={
            busy
              ? "Saving choice…"
              : plan.joined
                ? "Leave local plan"
                : "Join local plan"
          }
          disabled={busy}
          onPress={toggle}
        />
      }
    >
      <Note />
      <Status error={error} />
      {feedback && (
        <Text accessibilityLiveRegion="polite" style={s.feedback}>
          {feedback}
        </Text>
      )}
      <TribeEntrance float>
        <View style={[s.planHero, { backgroundColor: tribe.color }]}>
          <TribeDoodle id={tribe.id} size={125} />
          <Text style={s.kicker}>
            {plan.own ? "CREATED BY YOU · LOCAL" : "FICTIONAL SAMPLE PLAN"}
          </Text>
          <Text
            style={[
              s.title,
              { fontSize: 30, lineHeight: 38, textAlign: "center" },
            ]}
          >
            {plan.title}
          </Text>
          <View style={s.badge}>
            <Icon name={plan.joined ? "check" : "tribes"} size={18} />
            <Text style={s.small}>
              {plan.joined ? "You’re in · locally" : "Open to join · preview"}
            </Text>
          </View>
        </View>
      </TribeEntrance>
      <Heading>The little details</Heading>
      {[
        ["WHEN", plan.when],
        ["WHERE", plan.place],
        ["THE PLAN", plan.note || "No extra details yet."],
      ].map(([label, detail]) => (
        <View key={label} style={s.card}>
          <Text style={s.kicker}>{label}</Text>
          <Text style={s.body}>{detail}</Text>
        </View>
      ))}
      <View style={[s.card, { backgroundColor: c.lavender }]}>
        <Text style={s.title}>Keep the conversation going.</Text>
        <Text style={s.body}>
          Talk through timing, costs and questions in the Tribe room.
        </Text>
        <PrimaryAction
          label="Open this Tribe room"
          onPress={() => navigation.popTo("TribeRoom", { id: tribe.id })}
        />
      </View>
      <Text style={s.small}>
        No real attendance, booking or payment is recorded. Joining only updates
        your local preview.
      </Text>
    </Frame>
  );
}
const s = StyleSheet.create({
  body: { fontFamily: f.body, fontSize: 14, lineHeight: 22, color: c.ink },
  small: { fontFamily: f.medium, fontSize: 12, lineHeight: 19, color: c.ink },
  label: { fontFamily: f.bold, fontSize: 14, lineHeight: 22, color: c.ink },
  kicker: {
    fontFamily: f.bold,
    fontSize: 10,
    lineHeight: 16,
    letterSpacing: 0.7,
    color: c.ink,
  },
  title: { fontFamily: f.display, fontSize: 24, lineHeight: 31, color: c.ink },
  error: {
    fontFamily: f.medium,
    fontSize: 13,
    lineHeight: 21,
    color: c.error,
    marginBottom: 16,
  },
  feedback: {
    fontFamily: f.medium,
    fontSize: 12,
    lineHeight: 20,
    color: c.ink,
    backgroundColor: c.mint,
    padding: 12,
    marginBottom: 14,
    borderRadius: 12,
  },
  note: {
    padding: 13,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 14,
    backgroundColor: c.yellow,
    marginBottom: 20,
  },
  hero: {
    flexDirection: "row",
    gap: 15,
    alignItems: "center",
    padding: 18,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 22,
    marginBottom: 24,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  card: {
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 18,
    padding: 18,
    gap: 10,
    marginBottom: 18,
  },
  tribe: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 22,
    padding: 16,
    marginBottom: 16,
  },
  filter: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 12,
    padding: 13,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  search: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 14,
    paddingHorizontal: 12,
    backgroundColor: c.white,
    marginBottom: 18,
  },
  input: {
    flex: 1,
    minHeight: 50,
    fontFamily: f.body,
    fontSize: 13,
    color: c.ink,
  },
  messageRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "flex-start",
    marginBottom: 16,
  },
  bubble: {
    maxWidth: "84%",
    flexShrink: 1,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 17,
    padding: 14,
    gap: 8,
  },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 10 },
  composeInput: {
    flex: 1,
    minHeight: 52,
    maxHeight: 110,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 14,
    backgroundColor: c.white,
    padding: 13,
    fontFamily: f.body,
    fontSize: 14,
    lineHeight: 21,
    color: c.ink,
  },
  send: {
    width: 48,
    height: 52,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 14,
    backgroundColor: c.yellow,
    justifyContent: "center",
    alignItems: "center",
  },
  field: {
    minHeight: 54,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 14,
    backgroundColor: c.white,
    padding: 14,
    fontFamily: f.body,
    fontSize: 14,
    color: c.ink,
    lineHeight: 22,
  },
  planHero: {
    padding: 24,
    gap: 14,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 24,
    marginBottom: 25,
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    backgroundColor: c.paper,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 99,
  },
});
