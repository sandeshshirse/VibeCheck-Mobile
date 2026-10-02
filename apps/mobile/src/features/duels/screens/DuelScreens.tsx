import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  AppState,
} from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { Frame } from "../../dna/screens/LabScreens";
import {
  Action,
  PrimaryAction,
  Heading,
  Sheet,
} from "../../../shared/components/Primitives";
import {
  Avatar,
  StudentAvatar,
  Icon,
} from "../../../shared/components/Artwork";
import {
  DuelHero,
  DuelSticker,
  VSBurst,
  DuelArt,
} from "../../../shared/components/DuelArtwork";
import { TribeEntrance } from "../../../shared/components/TribeArtwork";
import { useDuels } from "../state/Duels";
import { useConnections } from "../../connections/state/Connections";
import { useProfileSnapshot } from "../../../shared/hooks/useProfileSnapshot";
import { duelCategories, duelPack, DuelSession } from "../data/duels";
import { score, Mode } from "../../friend-rounds/data/rounds";
import { students } from "../../discovery/data/students";
import { colors as c, fonts as f } from "../../../shared/theme/tokens";
const categoryName = (id: string) =>
  duelCategories.find((x) => x.id === id)?.title || "Duel";
const duelRoute = (x: DuelSession) =>
  x.stage === "question"
    ? "DuelQuestion"
    : x.stage === "reveal"
      ? "DuelReveal"
      : "DuelResult";
function DuelFrame({
  navigation,
  children,
  footer,
  title,
  subtitle,
}: {
  navigation: any;
  children: React.ReactNode;
  footer?: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / DUEL"
      title={title}
      subtitle={subtitle}
      footer={
        <View style={{ gap: 12 }}>
          {footer}
          <View style={s.nav}>
            {[
              ["Discover", "search", "Discover people"],
              ["Tribes", "tribes", "Browse Tribes"],
              ["DuelStart", "bolt", "Duel home"],
              ["Profile", "profile", "My profile"],
            ].map(([route, icon, label]) => (
              <Action
                key={route}
                label={label}
                onPress={() => navigation.navigate(route)}
                style={[
                  s.navItem,
                  route === "DuelStart" && { backgroundColor: c.yellow },
                ]}
              >
                <Icon name={icon as any} size={20} />
                <Text style={s.navText}>
                  {route === "DuelStart" ? "Duel" : route}
                </Text>
              </Action>
            ))}
          </View>
        </View>
      }
    >
      {children}
    </Frame>
  );
}
function Note() {
  return (
    <Text style={s.note}>
      LOCAL PREVIEW · Opponents are fictional. No challenge is sent.
    </Text>
  );
}
function ErrorNotice() {
  const { error } = useDuels();
  return error ? (
    <Text style={s.error} accessibilityRole="alert">
      {error}
    </Text>
  ) : null;
}
function Row({
  art,
  title,
  copy,
}: {
  art: DuelArt;
  title: string;
  copy?: string;
}) {
  return (
    <View style={s.row}>
      <DuelSticker name={art} size={36} />
      <View style={{ flex: 1 }}>
        <Text style={s.bold}>{title}</Text>
        {copy && <Text style={s.small}>{copy}</Text>}
      </View>
    </View>
  );
}
function Pair({ peer }: { peer: string }) {
  const { profile } = useProfileSnapshot();
  const student = students.find((x) => x.id === peer);
  return (
    <View style={s.pair}>
      <View style={s.person}>
        <Avatar variant={profile.avatar} size={72} />
        <Text style={s.bold}>You</Text>
      </View>
      <TribeEntrance float>
        <VSBurst size={60} />
      </TribeEntrance>
      <View style={s.person}>
        <StudentAvatar variant={student?.avatar || 0} size={72} />
        <Text style={s.bold}>{student?.name.split(" ")[0]}</Text>
      </View>
    </View>
  );
}
function Recover({ navigation }: any) {
  return (
    <DuelFrame navigation={navigation} title="FIND YOUR NEXT DUEL.">
      <Text style={s.body}>No saved duel is available here.</Text>
      <PrimaryAction
        label="Choose a new duel"
        onPress={() => navigation.popTo("DuelStart")}
      />
    </DuelFrame>
  );
}
export function DuelStartScreen({ navigation }: any) {
  const { active, ready, busy, history } = useDuels();
  const [help, setHelp] = useState(false);
  return (
    <DuelFrame
      navigation={navigation}
      title={"DUEL. DISCOVER.\nCONNECT."}
      subtitle="Real questions. Your kind of chaos."
      footer={
        <PrimaryAction
          label="Start a duel"
          disabled={!ready || busy}
          onPress={() => navigation.navigate("DuelCategories")}
        />
      }
    >
      <DuelHero />
      <View style={s.intro}>
        <Text style={s.heading}>Think you vibe together?</Text>
        <Text style={s.body}>
          Challenge a sample opponent in a playful personality duel.
        </Text>
      </View>
      <View style={s.card}>
        <Row art="swords" title="Answer ten fun questions" />
        <Row art="heart" title="Discover your common ground" />
        <Row art="trophy" title="Keep your local results" />
      </View>
      <Note />
      <ErrorNotice />
      {!ready && (
        <ActivityIndicator
          accessibilityLabel="Loading saved duels"
          color={c.purple}
        />
      )}
      {active && (
        <PrimaryAction
          label={
            active.stage === "result" ? "View my last duel" : "Resume my duel"
          }
          onPress={() => navigation.navigate(duelRoute(active))}
        />
      )}
      <View style={{ gap: 10, marginTop: 14 }}>
        <Action
          label="How duels work"
          onPress={() => setHelp(true)}
          style={s.option}
        >
          <Icon name="spark" />
          <Text style={s.bold}>How it works</Text>
          <Icon name="arrow" />
        </Action>
        <Action
          label="Open duel leaderboard"
          onPress={() => navigation.navigate("DuelBoard")}
          style={s.option}
        >
          <DuelSticker name="trophy" size={28} />
          <Text style={s.bold}>Leaderboard preview</Text>
          <Icon name="arrow" />
        </Action>
      </View>
      <Text style={s.small}>
        {history.length} completed local{" "}
        {history.length === 1 ? "duel" : "duels"} · nothing published
      </Text>
      <Sheet
        title="How duels work"
        visible={help}
        onClose={() => setHelp(false)}
      >
        <Row
          art="heart"
          title="Same Wavelength"
          copy="Compare how you both answer. No right or wrong choices."
        />
        <Row
          art="talk"
          title="Know Your Friend"
          copy="Answer for yourself, then predict the sample opponent. Both directions count."
        />
        <Row
          art="bulb"
          title="Choose when to reveal"
          copy="Keep answers private until the end, or opt into a reveal after each question. Real friend rounds still reveal only at the end."
        />
        <Text style={s.body}>
          The optional 20-second practice timer never submits for you. Skips do
          not count in the score. The demo result describes this question pack,
          not friendship quality.
        </Text>
      </Sheet>
    </DuelFrame>
  );
}
export function DuelCategoriesScreen({ navigation }: any) {
  const [selected, setSelected] = useState("values"),
    [mix, setMix] = useState<string[]>(["values", "random"]);
  return (
    <DuelFrame
      navigation={navigation}
      title={"PICK YOUR\nDUEL ENERGY."}
      subtitle="Eight ways to start a conversation."
      footer={
        <PrimaryAction
          label="Choose an opponent"
          disabled={selected === "mix" && mix.length < 2}
          onPress={() =>
            navigation.navigate("DuelOpponents", {
              category: selected,
              mix: selected === "mix" ? mix : [],
            })
          }
        />
      }
    >
      <View style={s.grid}>
        {duelCategories.map((x, i) => (
          <View key={x.id} style={s.tileWrap}>
            <TribeEntrance index={i}>
              <Action
                label={`Choose ${x.title} duel`}
                selected={selected === x.id}
                onPress={() => setSelected(x.id)}
                style={[
                  s.tile,
                  { backgroundColor: x.color },
                  selected === x.id && s.selected,
                ]}
              >
                <DuelSticker name={x.art} size={54} />
                <Text style={s.bold}>{x.title}</Text>
                <Text style={s.small}>
                  {selected === x.id ? "Selected ✓" : "Choose category"}
                </Text>
              </Action>
            </TribeEntrance>
          </View>
        ))}
      </View>
      <Text style={s.body}>
        {duelCategories.find((x) => x.id === selected)?.description}
      </Text>
      {selected === "mix" && (
        <View style={s.card}>
          <Heading>Build your mix</Heading>
          <Text style={s.body}>
            Select at least two categories. Your ten questions alternate between
            them.
          </Text>
          {duelCategories
            .filter((x) => x.id !== "mix")
            .map((x) => (
              <Action
                key={x.id}
                label={`Mix ${x.title}`}
                selected={mix.includes(x.id)}
                onPress={() =>
                  setMix(
                    mix.includes(x.id)
                      ? mix.filter((v) => v !== x.id)
                      : [...mix, x.id],
                  )
                }
                style={[
                  s.option,
                  mix.includes(x.id) && { backgroundColor: c.yellow },
                ]}
              >
                <Text style={s.bold}>{x.title}</Text>
                <Icon name={mix.includes(x.id) ? "check" : "tag"} />
              </Action>
            ))}
          {mix.length < 2 && (
            <Text style={s.error}>Choose at least two categories.</Text>
          )}
        </View>
      )}
    </DuelFrame>
  );
}
export function DuelOpponentsScreen({ navigation, route }: any) {
  const { mutual, ready } = useConnections();
  const [filter, setFilter] = useState("Sample");
  const pool =
    filter === "Friends"
      ? students.filter((x) => mutual.includes(x.id))
      : students;
  const pick = (peer: string) =>
    navigation.navigate("DuelLobby", { ...route.params, peer });
  return (
    <DuelFrame
      navigation={navigation}
      title={"PICK YOUR\nOTHER HALF."}
      subtitle={`${categoryName(route.params?.category)} · fictional opponents`}
    >
      <View style={s.filters}>
        {["Sample", "Friends", "Random"].map((x) => (
          <Action
            key={x}
            label={`Show ${x} duel opponents`}
            selected={filter === x}
            onPress={() => setFilter(x)}
            style={[s.filter, filter === x && { backgroundColor: c.yellow }]}
          >
            <Text style={s.bold}>{x}</Text>
          </Action>
        ))}
      </View>
      <Note />
      {filter === "Random" ? (
        <TribeEntrance float>
          <View
            style={[
              s.card,
              { backgroundColor: c.lavender, alignItems: "center" },
            ]}
          >
            <DuelSticker name="dice" size={86} />
            <Text style={s.heading}>Feeling lucky?</Text>
            <Text style={s.body}>
              Pick one of four sample students at random.
            </Text>
            <PrimaryAction
              label="Pick a random opponent"
              onPress={() =>
                pick(students[Math.floor(Math.random() * students.length)].id)
              }
            />
          </View>
        </TribeEntrance>
      ) : (
        <>
          {!ready && <ActivityIndicator color={c.purple} />}
          {ready && pool.length === 0 && (
            <View style={s.card}>
              <DuelSticker name="talk" size={58} />
              <Text style={s.heading}>A mutual hello first.</Text>
              <Text style={s.body}>
                Accept a sample connection request to see a friend here, or try
                a sample opponent.
              </Text>
              <PrimaryAction
                label="Show sample duel opponents"
                onPress={() => setFilter("Sample")}
              />
              <PrimaryAction
                label="View connection requests"
                onPress={() => navigation.navigate("Requests")}
              />
            </View>
          )}
          {pool.map((x, i) => (
            <TribeEntrance key={x.id} index={i}>
              <View style={s.card}>
                <View style={s.row}>
                  <StudentAvatar variant={x.avatar} size={64} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.heading}>{x.name}</Text>
                    <Text style={s.small}>{x.line}</Text>
                  </View>
                </View>
                <View style={s.tags}>
                  {x.tags.slice(0, 3).map((t) => (
                    <Text key={t} style={s.tag}>
                      {t}
                    </Text>
                  ))}
                </View>
                <PrimaryAction
                  label={`Choose ${x.name} for duel`}
                  onPress={() => pick(x.id)}
                />
              </View>
            </TribeEntrance>
          ))}
        </>
      )}
    </DuelFrame>
  );
}
export function DuelLobbyScreen({ navigation, route }: any) {
  const { active, ready, busy, commit } = useDuels();
  const [mode, setMode] = useState<Mode>("similarity"),
    [reveal, setReveal] = useState<"each" | "end">("end"),
    [timed, setTimed] = useState(false),
    [replace, setReplace] = useState(false);
  const params = route.params || {};
  const valid =
    students.some((x) => x.id === params.peer) &&
    duelCategories.some((x) => x.id === params.category) &&
    (params.category !== "mix" || params.mix?.length >= 2);
  if (!valid) return <Recover navigation={navigation} />;
  const start = async () => {
    const x: DuelSession = {
      id: `duel-${Date.now()}`,
      created: Date.now(),
      peer: params.peer,
      category: params.category,
      mix: params.mix || [],
      mode,
      reveal,
      timed,
      answers: [],
      stage: "question",
    };
    if (await commit(x)) {
      setReplace(false);
      navigation.replace("DuelQuestion");
    }
  };
  return (
    <DuelFrame
      navigation={navigation}
      title={"TWO MINDS.\nLET’S FIND THE VIBE."}
      subtitle="Review your round before you start."
      footer={
        <PrimaryAction
          label={busy ? "Saving…" : "Start sample duel"}
          disabled={!ready || busy}
          onPress={() =>
            active && active.stage !== "result" ? setReplace(true) : start()
          }
        />
      }
    >
      <Pair peer={params.peer} />
      <View style={s.card}>
        <Row
          art={duelCategories.find((x) => x.id === params.category)!.art}
          title={categoryName(params.category)}
          copy={
            params.category === "mix"
              ? params.mix.map(categoryName).join(" · ")
              : "Your selected question pack"
          }
        />
        <Row art="talk" title="10 shared questions" />
        <Row
          art="bulb"
          title={timed ? "20-second practice timer" : "Take your time"}
          copy="The timer never locks or submits an answer."
        />
      </View>
      <Heading>How do you want to play?</Heading>
      {(["similarity", "prediction"] as Mode[]).map((x) => (
        <Action
          key={x}
          label={`Duel mode ${x}`}
          selected={mode === x}
          onPress={() => setMode(x)}
          style={[s.card, mode === x && { backgroundColor: c.lavender }]}
        >
          <Text style={s.heading}>
            {x === "similarity" ? "Same Wavelength" : "Know Your Friend"}
          </Text>
          <Text style={s.body}>
            {x === "similarity"
              ? "Answer about yourself. See which choices match."
              : "Answer about yourself, then predict the other person."}
          </Text>
          <Text style={s.small}>
            {mode === x ? "Selected ✓" : "Choose this mode"}
          </Text>
        </Action>
      ))}
      <Heading>Answer reveal</Heading>
      <View style={s.filters}>
        {(["end", "each"] as const).map((x) => (
          <Action
            key={x}
            label={`Reveal ${x === "end" ? "at the end" : "after each question"}`}
            selected={reveal === x}
            onPress={() => setReveal(x)}
            style={[s.filter, reveal === x && { backgroundColor: c.yellow }]}
          >
            <Text style={s.bold}>
              {x === "end" ? "At the end" : "After each"}
            </Text>
          </Action>
        ))}
      </View>
      <Text style={s.small}>
        {reveal === "end"
          ? "Your choices stay under wraps until all ten questions finish."
          : "Open reveal: both choices appear after every question in this sample duel."}
      </Text>
      <Action
        label="Enable practice timer"
        selected={timed}
        onPress={() => setTimed(!timed)}
        style={[s.option, timed && { backgroundColor: c.mint }]}
      >
        <DuelSticker name="bulb" size={28} />
        <Text style={s.bold}>Practice timer: {timed ? "on" : "off"}</Text>
        <Icon name={timed ? "check" : "arrow"} />
      </Action>
      <Note />
      <ErrorNotice />
      <Sheet
        title="Start a new duel?"
        visible={replace}
        onClose={() => !busy && setReplace(false)}
      >
        <Text style={s.body}>
          Your unfinished sample duel will be replaced. Completed local results
          stay saved.
        </Text>
        <PrimaryAction
          label="Keep my current duel"
          onPress={() => setReplace(false)}
        />
        <PrimaryAction
          label="Replace unfinished duel"
          disabled={busy}
          onPress={start}
        />
        <ErrorNotice />
      </Sheet>
    </DuelFrame>
  );
}
function Progress({ count }: { count: number }) {
  return (
    <View style={s.progress}>
      {Array.from({ length: 10 }, (_, i) => (
        <View
          key={i}
          style={[
            s.segment,
            { backgroundColor: i < count ? c.purple : c.line },
          ]}
        />
      ))}
    </View>
  );
}
function usePracticeTimer(key: string, on: boolean) {
  const focused = useIsFocused();
  const [remaining, setRemaining] = useState(20),
    [paused, setPaused] = useState(false),
    [appActive, setAppActive] = useState(AppState.currentState === "active");
  useEffect(() => {
    setRemaining(20);
    setPaused(false);
  }, [key]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (v) =>
      setAppActive(v === "active"),
    );
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!on || !focused || !appActive || paused || remaining === 0) return;
    const id = setInterval(() => setRemaining((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(id);
  }, [on, focused, appActive, paused, remaining]);
  return {
    remaining,
    paused,
    toggle: () => setPaused((x) => !x),
    extend: () => {
      setRemaining(20);
      setPaused(false);
    },
  };
}
export function DuelQuestionScreen({ navigation }: any) {
  const { active, busy, ready, commit } = useDuels();
  const [self, setSelf] = useState<number | null>(null),
    [guess, setGuess] = useState<number | null>(null);
  const index = active?.answers.length || 0;
  const timer = usePracticeTimer(`${active?.id}-${index}`, !!active?.timed);
  useEffect(() => {
    setSelf(null);
    setGuess(null);
  }, [active?.id, index]);
  if (!ready)
    return (
      <DuelFrame navigation={navigation} title="LOADING YOUR DUEL.">
        <ActivityIndicator color={c.purple} />
      </DuelFrame>
    );
  if (!active) return <Recover navigation={navigation} />;
  if (active.stage !== "question")
    return (
      <DuelFrame navigation={navigation} title="YOUR DUEL IS SAVED.">
        <PrimaryAction
          label="Continue saved duel"
          onPress={() => navigation.replace(duelRoute(active))}
        />
      </DuelFrame>
    );
  const x = active,
    q = duelPack(x.category, x.mix)[index];
  const peer = students.find((v) => v.id === x.peer)!;
  const lock = async (skip = false) => {
    const answers = [
      ...x.answers,
      {
        self: skip ? null : self,
        guess: skip ? null : guess,
        peer: (index + peer.avatar) % 4,
        peerGuess: (index + 1) % 4,
      },
    ];
    if (await commit({ ...x, answers, stage: "reveal" }))
      navigation.replace("DuelReveal");
  };
  const options = (
    value: number | null,
    set: (n: number) => void,
    prefix: string,
  ) => (
    <View style={{ gap: 10 }}>
      {q.options.map((text, i) => (
        <TribeEntrance index={i} key={text}>
          <Action
            label={`${prefix}: ${text}`}
            selected={value === i}
            disabled={busy}
            onPress={() => set(i)}
            style={[s.option, value === i && { backgroundColor: c.yellow }]}
          >
            <View
              style={[
                s.letter,
                {
                  backgroundColor: [c.lavender, c.yellow, c.mint, "#F8B7A4"][i],
                },
              ]}
            >
              <Text style={s.bold}>{String.fromCharCode(65 + i)}</Text>
            </View>
            <Text style={[s.bold, { flex: 1 }]}>{text}</Text>
            {value === i && <Icon name="check" size={18} />}
          </Action>
        </TribeEntrance>
      ))}
    </View>
  );
  return (
    <DuelFrame
      navigation={navigation}
      title={`QUESTION ${index + 1}/10`}
      subtitle={categoryName(x.category)}
      footer={
        <PrimaryAction
          label={busy ? "Saving…" : "Lock duel answer"}
          disabled={
            busy || self === null || (x.mode === "prediction" && guess === null)
          }
          onPress={() => lock()}
        />
      }
    >
      <Pair peer={x.peer} />
      <Progress count={index} />
      {x.timed && (
        <View style={s.card}>
          <Text style={s.bold}>
            {timer.remaining === 0
              ? "Time is up. Your answer is still yours."
              : `${timer.remaining}s · practice timer ${timer.paused ? "paused" : ""}`}
          </Text>
          <Action
            label={
              timer.remaining === 0
                ? "Add twenty seconds"
                : timer.paused
                  ? "Resume practice timer"
                  : "Pause practice timer"
            }
            onPress={timer.remaining === 0 ? timer.extend : timer.toggle}
            style={s.option}
          >
            <Text style={s.bold}>
              {timer.remaining === 0
                ? "Add 20 seconds"
                : timer.paused
                  ? "Resume timer"
                  : "Pause timer"}
            </Text>
          </Action>
        </View>
      )}
      <TribeEntrance key={q.id}>
        <View style={[s.card, { backgroundColor: c.lavender }]}>
          <DuelSticker
            name={duelCategories.find((v) => v.id === x.category)!.art}
            size={35}
          />
          <Text style={s.heading}>{q.prompt}</Text>
        </View>
      </TribeEntrance>
      <Heading>My answer</Heading>
      {options(self, setSelf, "My duel answer")}
      {x.mode === "prediction" && (
        <>
          <Heading>I think {peer.name.split(" ")[0]} would choose…</Heading>
          {options(guess, setGuess, "My duel prediction")}
        </>
      )}
      <View style={[s.card, { backgroundColor: c.yellow }]}>
        <Row
          art="bulb"
          title="Be real. There’s no right or wrong."
          copy={
            x.reveal === "end"
              ? "Answers stay hidden until the end."
              : "Both choices are shown on the next page."
          }
        />
      </View>
      <Action
        label="Skip duel question"
        disabled={busy}
        onPress={() => lock(true)}
        style={s.option}
      >
        <Text style={s.bold}>Skip this question · not scored</Text>
      </Action>
      <ErrorNotice />
      <Note />
    </DuelFrame>
  );
}
export function DuelRevealScreen({ navigation, route }: any) {
  const { active, busy, commit } = useDuels();
  if (!active) return <Recover navigation={navigation} />;
  const x = active;
  const review = route.params?.review === true && x.answers.length === 10;
  const index = review
    ? Math.min(9, Math.max(0, route.params?.index || 0))
    : x.answers.length - 1;
  if (index < 0) return <Recover navigation={navigation} />;
  const q = duelPack(x.category, x.mix)[index],
    a = x.answers[index],
    peer = students.find((v) => v.id === x.peer)!;
  const open = review || x.reveal === "each" || x.answers.length === 10;
  const result = score([a], x.mode);
  const next = async () => {
    if (review) {
      if (index === 9) navigation.goBack();
      else navigation.setParams({ index: index + 1 });
      return;
    }
    const stage = x.answers.length === 10 ? "result" : "question";
    if (await commit({ ...x, stage }))
      navigation.replace(stage === "result" ? "DuelResult" : "DuelQuestion");
  };
  return (
    <DuelFrame
      navigation={navigation}
      title={open ? "THE ANSWER\nREVEAL." : "LOCKED IN.\nNO SPOILERS."}
      subtitle={`Question ${index + 1} / 10 · ${categoryName(x.category)}`}
      footer={
        <PrimaryAction
          label={
            busy
              ? "Saving…"
              : review
                ? index === 9
                  ? "Back to duel result"
                  : "Next answer comparison"
                : x.answers.length === 10
                  ? "See duel result"
                  : "Next duel question"
          }
          disabled={busy}
          onPress={next}
        />
      }
    >
      <Pair peer={x.peer} />
      <Progress count={index + 1} />
      {open ? (
        <>
          <TribeEntrance float>
            <View
              style={[
                s.card,
                {
                  backgroundColor: result.percent === 100 ? c.mint : c.lavender,
                },
              ]}
            >
              <Row
                art={result.percent === 100 ? "star" : "talk"}
                title={
                  result.total === 0
                    ? "A little mystery this time."
                    : result.percent === 100
                      ? "Great minds think alike!"
                      : "Different answers. More to talk about."
                }
              />
            </View>
          </TribeEntrance>
          <View style={s.card}>
            <Text style={s.heading}>{q.prompt}</Text>
            <Text style={s.bold}>
              You: {a.self === null ? "Skipped" : q.options[a.self]}
            </Text>
            <Text style={s.bold}>
              {peer.name.split(" ")[0]}: {q.options[a.peer]}
            </Text>
            {x.mode === "prediction" && (
              <>
                <Text style={s.body}>
                  Your prediction:{" "}
                  {a.guess === null ? "Skipped" : q.options[a.guess]}
                </Text>
                <Text style={s.body}>
                  Their sample prediction: {q.options[a.peerGuess]}
                </Text>
              </>
            )}
          </View>
          <TribeEntrance>
            <View
              style={[
                s.card,
                { backgroundColor: c.yellow, alignItems: "center" },
              ]}
            >
              <Text style={s.bold}>
                {x.mode === "similarity"
                  ? "Match on this question"
                  : "Prediction accuracy on this question"}
              </Text>
              <Text style={s.score}>
                {result.percent === null ? "—" : `${result.percent}%`}
              </Text>
              <Text style={s.small}>
                {result.total === 0
                  ? "Skipped · not scored"
                  : `${result.hits} / ${result.total} ${x.mode === "similarity" ? "comparable answers match" : "predictions correct"}`}
              </Text>
            </View>
          </TribeEntrance>
        </>
      ) : (
        <View style={[s.card, { backgroundColor: c.lavender }]}>
          <DuelSticker name="talk" size={68} />
          <Text style={s.heading}>Both answers are locked.</Text>
          <Text style={s.body}>
            The sample opponent’s choice stays hidden until all ten questions
            finish.
          </Text>
        </View>
      )}
      <View style={s.card}>
        <Row
          art="rocket"
          title={index === 9 ? "Ready for the full picture." : "Keep going!"}
          copy={`${9 - index} questions left in this round.`}
        />
      </View>
      <ErrorNotice />
      <Note />
    </DuelFrame>
  );
}
export function DuelResultScreen({ navigation }: any) {
  const { active } = useDuels();
  if (!active || active.answers.length !== 10)
    return <Recover navigation={navigation} />;
  const x = active,
    result = score(x.answers, x.mode),
    peer = students.find((v) => v.id === x.peer)!;
  const qs = duelPack(x.category, x.mix);
  const matches = x.answers
    .map((a, i) => ({ a, i }))
    .filter(({ a }) => a.self !== null && a.self === a.peer);
  return (
    <DuelFrame
      navigation={navigation}
      title={"YOUR ROUND.\nYOUR COMMON GROUND."}
      subtitle={categoryName(x.category)}
      footer={
        <PrimaryAction
          label="Play another duel"
          onPress={() => navigation.popTo("DuelStart")}
        />
      }
    >
      <TribeEntrance float>
        <View
          style={[
            s.card,
            { backgroundColor: c.lavender, alignItems: "center" },
          ]}
        >
          <Row
            art="heart"
            title={
              x.mode === "similarity"
                ? "Your answer similarity"
                : "Your mutual prediction accuracy"
            }
          />
          <Pair peer={x.peer} />
          <Text style={s.score}>
            {result.percent === null ? "—" : `${result.percent}%`}
          </Text>
          <Text style={s.bold}>
            {result.hits} / {result.total}{" "}
            {x.mode === "similarity"
              ? "comparable choices match"
              : "predictions correct"}
          </Text>
          <Text style={s.small}>
            A playful result for this pack, not a measure of friendship.
          </Text>
        </View>
      </TribeEntrance>
      <Heading>What you both picked</Heading>
      <View style={s.card}>
        {matches.length ? (
          matches.slice(0, 4).map(({ a, i }) => (
            <View key={i} style={s.row}>
              <DuelSticker
                name={["heart", "star", "talk", "rocket"][i % 4] as DuelArt}
                size={32}
              />
              <View style={{ flex: 1 }}>
                <Text style={s.small}>{qs[i].prompt}</Text>
                <Text style={s.bold}>{qs[i].options[a.self!]}</Text>
              </View>
            </View>
          ))
        ) : (
          <>
            <DuelSticker name="talk" size={48} />
            <Text style={s.body}>
              No shared choices this time. Ask each other what made you pick
              differently.
            </Text>
          </>
        )}
      </View>
      <View style={[s.card, { backgroundColor: c.mint }]}>
        <Row
          art="bulb"
          title="What makes you click?"
          copy="Try asking: ‘Which answer surprised you most?’ The conversation matters more than the score."
        />
      </View>
      <View style={{ gap: 12 }}>
        <PrimaryAction
          label="Compare all duel answers"
          onPress={() =>
            navigation.navigate("DuelReveal", { review: true, index: 0 })
          }
        />
        <PrimaryAction
          label={`View ${peer.name}'s profile`}
          onPress={() => navigation.navigate("Student", { id: peer.id })}
        />
        <PrimaryAction
          label="View duel leaderboard"
          onPress={() => navigation.navigate("DuelBoard")}
        />
      </View>
      <Note />
    </DuelFrame>
  );
}
export function DuelBoardScreen({ navigation }: any) {
  const { history } = useDuels(),
    { mutual } = useConnections();
  const [filter, setFilter] = useState("Global");
  const [tribe, setTribe] = useState("friendship");
  const sample = students.filter((x) =>
    filter === "Friends"
      ? mutual.includes(x.id)
      : filter === "Tribes"
        ? x.worlds.includes(tribe)
        : true,
  );
  const points = [2450, 2310, 2130, 1980];
  const myPoints = history.reduce((n, x) => n + x.hits * 10, 0);
  return (
    <DuelFrame
      navigation={navigation}
      title={"TOP VIBES.\nGOOD COMPANY."}
      subtitle="Leaderboard layout preview · fictional rows"
    >
      <TribeEntrance float>
        <View style={[s.card, { backgroundColor: c.lavender }]}>
          <Row
            art="trophy"
            title="Top Vibes"
            copy="Sample board · no live rankings"
          />
        </View>
      </TribeEntrance>
      <View style={s.filters}>
        {["Global", "Friends", "Tribes"].map((x) => (
          <Action
            key={x}
            label={`Show ${x} leaderboard`}
            selected={filter === x}
            onPress={() => setFilter(x)}
            style={[s.filter, filter === x && { backgroundColor: c.yellow }]}
          >
            <Text style={s.bold}>{x}</Text>
          </Action>
        ))}
      </View>
      {filter === "Tribes" && (
        <View style={s.tags}>
          {["friendship", "coding", "movies", "food"].map((x) => (
            <Action
              key={x}
              label={`Leaderboard topic ${x}`}
              selected={tribe === x}
              onPress={() => setTribe(x)}
              style={[s.filter, tribe === x && { backgroundColor: c.mint }]}
            >
              <Text style={s.small}>{x}</Text>
            </Action>
          ))}
        </View>
      )}
      <Text style={s.small}>
        Sample points below demonstrate the layout. They are not measured
        student activity.
      </Text>
      <View style={s.card}>
        {sample.length ? (
          sample.map((x, i) => (
            <View
              key={x.id}
              style={[
                s.row,
                i === 0 && {
                  backgroundColor: c.yellow,
                  borderRadius: 12,
                  padding: 8,
                },
              ]}
            >
              <Text style={s.rank}>{i + 1}</Text>
              <StudentAvatar variant={x.avatar} size={46} />
              <View style={{ flex: 1 }}>
                <Text style={s.bold}>{x.name}</Text>
                <Text style={s.small}>Sample points</Text>
              </View>
              <Text style={s.bold}>{points[students.indexOf(x)]}</Text>
            </View>
          ))
        ) : (
          <Text style={s.body}>
            No mutual friends yet. Try the Global sample board or accept a
            sample request.
          </Text>
        )}
      </View>
      <View style={[s.card, { backgroundColor: c.yellow }]}>
        <Row
          art="swords"
          title="You · local practice"
          copy={`${myPoints} local points · ${history.length} completed duels`}
        />
        <Text style={s.small}>
          10 points per matching choice or correct prediction. Not placed in the
          sample ranking.
        </Text>
      </View>
      <Heading>Recent local results</Heading>
      {history.length ? (
        history.slice(0, 10).map((x) => (
          <View key={x.id} style={s.card}>
            <Text style={s.bold}>
              {categoryName(x.category)} with{" "}
              {students.find((v) => v.id === x.peer)?.name.split(" ")[0]}
            </Text>
            <Text style={s.body}>
              {x.mode === "similarity"
                ? "Answer similarity"
                : "Prediction accuracy"}
              : {x.percent === null ? "Not scored" : `${x.percent}%`} · {x.hits}
              /{x.total}
            </Text>
            <Text style={s.small}>
              {new Intl.DateTimeFormat("en-IN", {
                dateStyle: "medium",
                timeStyle: "short",
                timeZone: "Asia/Kolkata",
              }).format(x.created)}
            </Text>
          </View>
        ))
      ) : (
        <Text style={s.body}>
          Complete your first sample duel to keep a result here.
        </Text>
      )}
      <Note />
    </DuelFrame>
  );
}
const s = StyleSheet.create({
  body: { fontFamily: f.body, fontSize: 14, lineHeight: 22, color: c.ink },
  bold: { fontFamily: f.bold, fontSize: 14, lineHeight: 21, color: c.ink },
  small: { fontFamily: f.medium, fontSize: 12, lineHeight: 19, color: c.ink },
  heading: {
    fontFamily: f.display,
    fontSize: 25,
    lineHeight: 33,
    color: c.ink,
  },
  score: { fontFamily: f.display, fontSize: 76, lineHeight: 96, color: c.ink },
  rank: { fontFamily: f.display, fontSize: 25, color: c.ink },
  card: {
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 22,
    padding: 18,
    gap: 14,
    marginBottom: 20,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 44 },
  intro: { alignItems: "center", paddingVertical: 20, gap: 8 },
  note: {
    fontFamily: f.medium,
    fontSize: 12,
    lineHeight: 19,
    color: c.ink,
    marginVertical: 14,
  },
  error: {
    fontFamily: f.body,
    fontSize: 14,
    lineHeight: 22,
    color: c.error,
    marginVertical: 12,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, marginBottom: 20 },
  tileWrap: { width: "48%", flexGrow: 1 },
  tile: {
    minHeight: 146,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 16,
    padding: 12,
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  selected: { borderWidth: 3 },
  filters: { flexDirection: "row", gap: 8, marginBottom: 18 },
  filter: {
    minHeight: 46,
    padding: 12,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  option: {
    minHeight: 54,
    padding: 12,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  pair: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
    marginBottom: 18,
  },
  person: { alignItems: "center", gap: 8, flex: 1 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tag: {
    fontFamily: f.medium,
    fontSize: 12,
    lineHeight: 18,
    color: c.ink,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 10,
    backgroundColor: c.mint,
  },
  letter: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: c.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  progress: { flexDirection: "row", gap: 4, marginBottom: 22 },
  segment: { flex: 1, height: 8, borderRadius: 4 },
  nav: { flexDirection: "row", justifyContent: "space-around", gap: 6 },
  navItem: {
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    padding: 5,
    borderRadius: 10,
    gap: 2,
  },
  navText: { fontFamily: f.medium, fontSize: 10, lineHeight: 14, color: c.ink },
});
