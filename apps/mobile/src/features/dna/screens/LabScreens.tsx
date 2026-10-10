import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  Animated,
  Easing,
  useWindowDimensions,
  AppState,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useIsFocused } from "@react-navigation/native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors as c, fonts as f } from "../../../shared/theme/tokens";
import { Icon, Scribble } from "../../../shared/components/Artwork";
import {
  Action,
  CircleButton,
  PrimaryAction,
  MotionContext,
  Heading,
} from "../../../shared/components/Primitives";
import { categories, Category, emptyEntry, Entry, levels } from "../data/lab";
import { DNACard } from "../../../shared/components/DNACard";
import { useLab } from "../state/LabState";
function useFloat() {
  const { reduced } = useLab();
  const focused = useIsFocused();
  const value = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let loop: Animated.CompositeAnimation | undefined;
    const start = () => {
      loop?.stop();
      value.setValue(0);
      if (reduced || !focused || AppState.currentState === "background") return;
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(value, {
            toValue: 1,
            duration: 2100,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
          Animated.timing(value, {
            toValue: 0,
            duration: 2100,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: true,
          }),
        ]),
      );
      loop.start();
    };
    start();
    const sub = AppState.addEventListener("change", start);
    return () => {
      loop?.stop();
      sub.remove();
    };
  }, [reduced, focused, value]);
  return value;
}
export function Frame({
  navigation,
  title,
  subtitle,
  children,
  footer,
  brand = "VIBECHECK / LAB",
  keyboard = false,
  tone = "student",
  hideBack = false,
}: {
  navigation: any;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  brand?: string;
  keyboard?: boolean;
  tone?: "student" | "admin";
  hideBack?: boolean;
}) {
  const inset = useSafeAreaInsets();
  const { reduced, pauseMotion, setPauseMotion, ready } = useLab();
  const isFocused = useIsFocused();
  const enter = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(enter, {
      toValue: 1,
      duration: reduced ? 0 : 360,
      useNativeDriver: true,
    }).start();
  }, [reduced, enter]);
  return (
    <MotionContext.Provider value={reduced}>
      <KeyboardAvoidingView
        style={s.outer}
        behavior={keyboard && Platform.OS === "ios" ? "padding" : undefined}
      >
        <View
          role={Platform.OS === "web" && isFocused ? "main" : undefined}
          style={[
            s.shell,
            { paddingTop: inset.top },
            tone === "admin" && { backgroundColor: c.white },
          ]}
        >
          <View style={s.top}>
            {hideBack ? (
              <View style={{ width: 44, height: 44 }} />
            ) : (
              <CircleButton
                icon="back"
                label="Go back"
                disabled={!navigation.canGoBack()}
                onPress={() => navigation.goBack()}
              />
            )}
            <Text style={s.brand}>{brand}</Text>
            <CircleButton
              icon={pauseMotion ? "moon" : "spark"}
              label={pauseMotion ? "Resume animations" : "Pause animations"}
              onPress={() => setPauseMotion(!pauseMotion)}
            />
          </View>
          {ready ? (
            <ScrollView
              tabIndex={0}
              contentContainerStyle={s.scroll}
              keyboardShouldPersistTaps="handled"
            >
              <Animated.View
                style={{
                  opacity: enter,
                  transform: [
                    {
                      translateY: enter.interpolate({
                        inputRange: [0, 1],
                        outputRange: [12, 0],
                      }),
                    },
                  ],
                }}
              >
                <View style={s.titleRow}>
                  <View style={{ flex: 1 }}>
                    <Text accessibilityRole="header" style={s.title}>
                      {title}
                    </Text>
                    {subtitle && <Text style={s.sub}>{subtitle}</Text>}
                  </View>
                  <View
                    style={{
                      position: "absolute",
                      right: 0,
                      top: -12,
                      transform: [{ scale: 0.35 }, { rotate: "-10deg" }],
                    }}
                  >
                    <Scribble />
                  </View>
                </View>
                {children}
              </Animated.View>
            </ScrollView>
          ) : (
            <ActivityIndicator
              accessibilityLabel="Loading your DNA preview"
              style={{ flex: 1 }}
              color={c.purple}
            />
          )}
          {footer && (
            <View
              style={[s.footer, { paddingBottom: Math.max(16, inset.bottom) }]}
            >
              {footer}
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </MotionContext.Provider>
  );
}
function Chip({
  text,
  onPress,
  selected = false,
}: {
  text: string;
  onPress?: () => void;
  selected?: boolean;
}) {
  return onPress ? (
    <Action
      label={text}
      selected={selected}
      onPress={onPress}
      style={[s.chip, selected && s.selected]}
    >
      <Text style={s.chipText}>
        {selected ? "✓ " : ""}
        {text}
      </Text>
    </Action>
  ) : (
    <View style={s.chip}>
      <Text style={s.chipText}>{text}</Text>
    </View>
  );
}
function CategoryCard({
  cat,
  onPress,
  detail,
}: {
  cat: Category;
  onPress: () => void;
  detail?: string;
}) {
  return (
    <Action
      label={`Explore ${cat.title}`}
      onPress={onPress}
      style={[s.catCard, { backgroundColor: cat.color }]}
    >
      <View style={s.row}>
        <View style={s.badge}>
          <Icon name={cat.icon} size={26} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.cardTitle}>{cat.title}</Text>
          <Text style={s.small}>{detail || cat.subtitle}</Text>
        </View>
        <Icon name="arrow" />
      </View>
    </Action>
  );
}
function DNAWeb({ onSelect }: { onSelect: (cat: Category) => void }) {
  const { data } = useLab();
  const { width } = useWindowDimensions();
  return (
    <DNACard
      size={Math.min(width - 76, 370)}
      worlds={categories.map((cat) => ({ ...cat, level: data[cat.id]?.level }))}
      onSelect={(id) => onSelect(categories.find((cat) => cat.id === id)!)}
    />
  );
}
export function LabScreen({ navigation }: any) {
  const { data, storageNotice } = useLab();
  const count = Object.values(data).filter((e) => e.cursor === 3).length;
  return (
    <Frame
      navigation={navigation}
      title={"YOUR KIND OF\nCOMPLICATED."}
      subtitle="A little chaos. A whole lot of you."
      footer={
        <PrimaryAction
          label="Explore categories"
          onPress={() => navigation.navigate("Categories")}
        />
      }
    >
      <View style={s.eyebrow}>
        <Icon name="dna" size={16} />
        <Text style={s.kicker}>THE DNA LAB · LOCAL PREVIEW</Text>
      </View>
      <View style={[s.webCard, { backgroundColor: c.lavender }]}>
        <View style={s.row}>
          <Text style={s.cardTitle}>My vibe web</Text>
          <View style={s.tinyPill}>
            <Text style={s.small}>4 sample worlds</Text>
          </View>
        </View>
        <DNAWeb
          onSelect={(cat) => navigation.navigate("Category", { id: cat.id })}
        />
        <Action
          label="Expand my DNA web"
          onPress={() => navigation.navigate("Web")}
          style={s.expand}
        >
          <Text style={s.medium}>Tap into your universe</Text>
          <Icon name="arrow" size={20} />
        </Action>
      </View>
      <View style={[s.note, { backgroundColor: c.yellow }]}>
        <Icon name="bolt" />
        <View style={{ flex: 1 }}>
          <Text style={s.medium}>Still loading your lore?</Text>
          <Text style={s.small}>
            {count} / 4 sample rounds explored. No right answers here.
          </Text>
        </View>
      </View>
      {storageNotice && (
        <Text accessibilityRole="alert" style={s.error}>
          {storageNotice}
        </Text>
      )}
      <Heading>Pick a rabbit hole</Heading>
      <Text style={s.sub}>Choose tags. Answer a few. Make it yours.</Text>
      <View style={s.stack}>
        {categories.slice(0, 2).map((cat) => (
          <CategoryCard
            key={cat.id}
            cat={cat}
            onPress={() => navigation.navigate("Category", { id: cat.id })}
          />
        ))}
      </View>
      <View style={[s.future, { backgroundColor: c.mint }]}>
        <View style={s.row}>
          <Icon name="tribes" />
          <Text style={s.cardTitle}>Same brain, different person?</Text>
        </View>
        <Text style={s.sub}>
          Coming next: a private 10-question round with a mutual friend. Campus
          leaderboards will be optional for both of you.
        </Text>
        <Text style={s.kicker}>FRIEND ROUNDS · NOT LIVE YET</Text>
      </View>
      <Text style={s.caption}>
        Your web is a playful interest map, not a scientific personality test.
        Nothing here is public.
      </Text>
    </Frame>
  );
}
export function CategoriesScreen({ navigation }: any) {
  const [search, setSearch] = useState("");
  const { data } = useLab();
  const filtered = categories.filter((c) =>
    (c.title + " " + c.tags.join(" "))
      .toLowerCase()
      .includes(search.trim().toLowerCase()),
  );
  return (
    <Frame
      navigation={navigation}
      title={"FIND YOUR\nRABBIT HOLE."}
      subtitle="Your interests have range. We love that."
    >
      <View style={s.search}>
        <Icon name="search" size={20} />
        <TextInput
          accessibilityLabel="Search categories"
          placeholder="Search worlds or tags…"
          placeholderTextColor={c.muted}
          value={search}
          onChangeText={setSearch}
          style={[s.body, { flex: 1, minHeight: 48 }]}
        />
        {search && (
          <CircleButton
            icon="close"
            label="Clear search"
            onPress={() => setSearch("")}
          />
        )}
      </View>
      <View style={s.row}>
        <Text style={s.kicker}>STARTER COLLECTION</Text>
        <Text style={s.small}>{filtered.length} worlds</Text>
      </View>
      <View style={s.stack}>
        {filtered.map((cat) => (
          <CategoryCard
            key={cat.id}
            cat={cat}
            detail={
              data[cat.id]
                ? `${data[cat.id].tags.length} tags · ${data[cat.id].cursor}/3 questions explored`
                : cat.subtitle
            }
            onPress={() => navigation.navigate("Category", { id: cat.id })}
          />
        ))}
      </View>
      {!filtered.length && (
        <View style={s.future}>
          <Text style={s.cardTitle}>No rabbit hole found.</Text>
          <Text style={s.sub}>Try “coffee”, “coding” or “friendship”.</Text>
          <PrimaryAction
            label="Show all categories"
            onPress={() => setSearch("")}
          />
        </View>
      )}
      <View style={[s.note, { backgroundColor: c.lavender }]}>
        <Icon name="spark" />
        <Text style={[s.small, { flex: 1 }]}>
          Only four sample categories for this design preview. More worlds come
          after we finalise the experience.
        </Text>
      </View>
    </Frame>
  );
}
export function WebScreen({ navigation }: any) {
  const { data } = useLab();
  const [selected, setSelected] = useState(categories[0]);
  const e = data[selected.id];
  return (
    <Frame
      navigation={navigation}
      title="A WEB OF YOU."
      subtitle="Tap a world. Find the little things that connect."
    >
      <View style={[s.webCard, { backgroundColor: c.lavender }]}>
        <DNAWeb onSelect={setSelected} />
        <Text style={s.caption}>
          Reveal categories to explore your chosen interests.
        </Text>
      </View>
      <View style={[s.future, { backgroundColor: selected.color }]}>
        <Text style={s.kicker}>IN FOCUS</Text>
        <Text style={s.title}>{selected.title}</Text>
        <Text style={s.sub}>
          {e ? levels[e.level] : "Unexplored · choose your interest level"}
        </Text>
        <View style={s.wrap}>
          {(e?.tags || []).map((t) => (
            <Chip key={t} text={t} />
          ))}
        </View>
        {!e?.tags.length && (
          <Text style={s.small}>Your tags will appear here.</Text>
        )}
        <PrimaryAction
          label={`Edit ${selected.title}`}
          onPress={() => navigation.navigate("Category", { id: selected.id })}
        />
      </View>
      <Heading>Your web, as a list</Heading>
      <View style={s.stack}>
        {categories.map((cat) => (
          <CategoryCard
            key={cat.id}
            cat={cat}
            detail={
              data[cat.id] ? levels[data[cat.id].level] : "Not explored yet"
            }
            onPress={() => {
              setSelected(cat);
              navigation.navigate("Category", { id: cat.id });
            }}
          />
        ))}
      </View>
    </Frame>
  );
}
export function CategoryScreen({ navigation, route }: any) {
  const cat = categories.find((c) => c.id === route.params?.id);
  const { data, save } = useLab();
  const [draft, setDraft] = useState<Entry>(() => ({
    ...((cat && data[cat.id]) || emptyEntry()),
    tags: [...((cat && data[cat.id]?.tags) || [])],
  }));
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  if (!cat)
    return (
      <Frame navigation={navigation} title="WORLD NOT FOUND.">
        <Text style={s.sub}>Go back and choose a sample category.</Text>
      </Frame>
    );
  const persist = async (start: boolean) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await save(cat.id, {
        ...draft,
        answers: data[cat.id]?.answers || draft.answers,
        cursor: data[cat.id]?.cursor || draft.cursor,
      });
      setNotice("Saved on this device.");
      if (start) navigation.navigate("Questions", { id: cat.id });
    } catch {
      setError(
        "Could not save. Your choices are still here. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };
  const toggle = (tag: string) => {
    setNotice("");
    if (draft.tags.includes(tag))
      setDraft({ ...draft, tags: draft.tags.filter((t) => t !== tag) });
    else if (draft.tags.length < 6)
      setDraft({ ...draft, tags: [...draft.tags, tag] });
    else setError("Pick up to 6 tags. Remove one to swap it.");
  };
  return (
    <Frame
      navigation={navigation}
      title={`${cat.title.toUpperCase()}.\nYOUR WAY.`}
      subtitle={cat.subtitle}
      footer={
        <PrimaryAction
          label={
            busy
              ? "Saving…"
              : (data[cat.id]?.cursor ?? draft.cursor) === 3
                ? "Review my answers"
                : (data[cat.id]?.cursor ?? draft.cursor) > 0
                  ? "Continue mini round"
                  : "Start mini round"
          }
          disabled={busy}
          onPress={() => persist(true)}
        />
      }
    >
      <View style={[s.categoryHero, { backgroundColor: cat.color }]}>
        <Icon name={cat.icon} size={70} />
        <View style={{ flex: 1 }}>
          <Text style={s.cardTitle}>No boxes. Just little clues.</Text>
          <Text style={s.small}>8 sample tags · 3 playful questions</Text>
        </View>
      </View>
      <Heading>How much is this your thing?</Heading>
      <View style={s.wrap}>
        {levels.map((level, i) => (
          <Chip
            key={level}
            text={level}
            selected={draft.level === i}
            onPress={() => {
              setDraft({ ...draft, level: i });
              setNotice("");
            }}
          />
        ))}
      </View>
      <View style={s.sectionHead}>
        <Heading>Pick your flavour</Heading>
        <Text style={s.small}>{draft.tags.length}/6 selected</Text>
      </View>
      <Text style={s.sub}>
        Choose a few that feel like you. Skipping is fine.
      </Text>
      <View style={s.wrap}>
        {cat.tags.map((tag) => (
          <Chip
            key={tag}
            text={tag}
            selected={draft.tags.includes(tag)}
            onPress={() => {
              setError("");
              toggle(tag);
            }}
          />
        ))}
      </View>
      {error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      {notice && (
        <Text accessibilityLiveRegion="polite" style={s.success}>
          {notice}
        </Text>
      )}
      <Action
        label="Save tags only"
        disabled={busy}
        onPress={() => persist(false)}
        style={s.secondary}
      >
        <Text style={s.medium}>Save tags only</Text>
        <Icon name="check" size={19} />
      </Action>
      <View style={[s.future, { backgroundColor: c.lavender }]}>
        <Icon name="spark" size={30} />
        <Text style={s.cardTitle}>A tiny peek into your brain.</Text>
        <Text style={s.sub}>
          Answer at your pace. You can skip, go back, or come back later. Your
          answers stay in this local preview.
        </Text>
      </View>
    </Frame>
  );
}
export function QuestionsScreen({ navigation, route }: any) {
  const cat = categories.find((c) => c.id === route.params?.id)!;
  const { data, save } = useLab();
  const initial = data[cat.id] || emptyEntry();
  const [index, setIndex] = useState(initial.cursor === 3 ? 0 : initial.cursor),
    [answer, setAnswer] = useState<string | undefined>(
      initial.answers[
        cat.questions[initial.cursor === 3 ? 0 : initial.cursor].id
      ],
    ),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const question = cat.questions[index];
  const transition = useRef(new Animated.Value(1)).current;
  const { reduced } = useLab();
  useEffect(() => {
    transition.setValue(reduced ? 1 : 0);
    Animated.timing(transition, {
      toValue: 1,
      duration: reduced ? 0 : 260,
      useNativeDriver: true,
    }).start();
  }, [index, reduced, transition]);
  const advance = async (skip = false) => {
    if (busy) return;
    setBusy(true);
    setError("");
    const e = data[cat.id] || emptyEntry();
    const answers = { ...e.answers };
    if (skip) delete answers[question.id];
    else if (answer) answers[question.id] = answer;
    try {
      await save(cat.id, {
        ...e,
        answers,
        cursor: Math.max(e.cursor, index + 1),
      });
      if (index === 2) navigation.replace("Result", { id: cat.id });
      else {
        setIndex(index + 1);
        setAnswer(answers[cat.questions[index + 1].id]);
      }
    } catch {
      setError("Could not save your answer. Keep it here and try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Frame
      navigation={navigation}
      title={"LET’S GET\nA LITTLE REAL."}
      subtitle={`${cat.title} · solo mini round`}
      footer={
        <View style={{ gap: 9 }}>
          <PrimaryAction
            label={
              busy
                ? "Saving…"
                : index === 2
                  ? "See my little recap"
                  : "Lock it & next"
            }
            disabled={busy || !answer}
            onPress={() => advance()}
          />
          <Action
            label="Skip this question"
            disabled={busy}
            onPress={() => advance(true)}
            style={s.skip}
          >
            <Text style={s.small}>Not my question. Skip →</Text>
          </Action>
        </View>
      }
    >
      <View style={s.row}>
        <Text style={s.kicker}>QUESTION {index + 1} / 3</Text>
        <Text style={s.small}>No right or wrong.</Text>
      </View>
      <View
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: 3, now: index + 1 }}
        accessibilityLabel={`Question ${index + 1} of 3`}
        style={s.progress}
      >
        <View
          style={[s.progressFill, { width: `${((index + 1) / 3) * 100}%` }]}
        />
      </View>
      <Animated.View
        style={{
          opacity: transition,
          transform: [
            {
              translateX: transition.interpolate({
                inputRange: [0, 1],
                outputRange: [18, 0],
              }),
            },
          ],
        }}
      >
        <View style={[s.questionCard, { backgroundColor: cat.color }]}>
          <Icon name={cat.icon} size={34} />
          <Text accessibilityRole="header" style={s.question}>
            {question.prompt}
          </Text>
          <Text style={s.sub}>{question.aside}</Text>
          <View
            style={{ alignSelf: "flex-end", transform: [{ rotate: "-12deg" }] }}
          >
            <Scribble />
          </View>
        </View>
        <View style={s.stack}>
          {question.options.map((option, i) => (
            <Action
              key={option}
              label={option}
              selected={answer === option}
              onPress={() => setAnswer(option)}
              style={[s.answer, answer === option && s.selected]}
            >
              <Text style={s.letter}>
                {answer === option ? "✓" : String.fromCharCode(65 + i)}
              </Text>
              <Text style={[s.medium, { flex: 1 }]}>{option}</Text>
            </Action>
          ))}
        </View>
      </Animated.View>
      {error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      {index > 0 && (
        <Action
          label="Previous question"
          disabled={busy}
          onPress={() => {
            setIndex(index - 1);
            setAnswer(data[cat.id]?.answers[cat.questions[index - 1].id]);
          }}
          style={s.secondary}
        >
          <Text style={s.medium}>← Previous question</Text>
        </Action>
      )}
      <Text style={s.caption}>
        Leaving? Completed answers are saved on this device. Your current choice
        saves when you tap Next.
      </Text>
    </Frame>
  );
}
export function ResultScreen({ navigation, route }: any) {
  const cat = categories.find((c) => c.id === route.params?.id)!;
  const { data } = useLab();
  const e = data[cat.id] || emptyEntry();
  const float = useFloat();
  return (
    <Frame
      navigation={navigation}
      title={"MORE YOU.\nLESS GUESSWORK."}
      subtitle={`${cat.title} mini round complete.`}
      footer={
        <PrimaryAction
          label="Back to my DNA Lab"
          onPress={() => navigation.popTo("Lab")}
        />
      }
    >
      <View style={[s.result, { backgroundColor: c.yellow }]}>
        <Animated.View
          style={{
            transform: [
              {
                rotate: float.interpolate({
                  inputRange: [0, 1],
                  outputRange: ["-8deg", "8deg"],
                }),
              },
            ],
          }}
        >
          <Icon name="spark" size={66} />
        </Animated.View>
        <Text style={s.resultTitle}>Lore unlocked.</Text>
        <Text style={s.sub}>
          {Object.keys(e.answers).length} answers ·{" "}
          {3 - Object.keys(e.answers).length} skipped
        </Text>
        <Text style={s.small}>
          Your interests are yours to define. This round doesn’t assign you a
          personality score.
        </Text>
      </View>
      <Heading>Your little recap</Heading>
      <View style={s.stack}>
        {cat.questions.map((q, i) => (
          <View key={q.id} style={s.recap}>
            <Text style={s.kicker}>0{i + 1}</Text>
            <Text style={s.medium}>{q.prompt}</Text>
            <Text style={s.sub}>
              {e.answers[q.id] || "Skipped. Totally okay."}
            </Text>
          </View>
        ))}
      </View>
      <Action
        label="Review my answers"
        onPress={() => navigation.replace("Questions", { id: cat.id })}
        style={s.secondary}
      >
        <Text style={s.medium}>Review my answers</Text>
        <Icon name="edit" size={19} />
      </Action>
      <Action
        label="See my expanded web"
        onPress={() => navigation.navigate("Web")}
        style={s.secondary}
      >
        <Text style={s.medium}>See my expanded web</Text>
        <Icon name="dna" size={19} />
      </Action>
    </Frame>
  );
}
const s = StyleSheet.create({
  outer: { flex: 1, backgroundColor: c.mint, alignItems: "center" },
  shell: { flex: 1, width: "100%", maxWidth: 460, backgroundColor: c.paper },
  top: {
    paddingHorizontal: 22,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderColor: c.line,
  },
  brand: {
    fontFamily: f.bold,
    fontSize: 12,
    letterSpacing: 1.2,
    color: c.ink,
    flexShrink: 1,
    textAlign: "center",
  },
  scroll: { padding: 22, paddingBottom: 34 },
  titleRow: { flexDirection: "row", alignItems: "center", marginBottom: 22 },
  title: { fontFamily: f.display, fontSize: 37, lineHeight: 44, color: c.ink },
  sub: {
    fontFamily: f.body,
    fontSize: 14,
    lineHeight: 21,
    color: c.ink,
    marginTop: 7,
  },
  body: { fontFamily: f.body, fontSize: 15, color: c.ink },
  medium: { fontFamily: f.bold, fontSize: 14, lineHeight: 21, color: c.ink },
  small: { fontFamily: f.body, fontSize: 12, lineHeight: 18, color: c.ink },
  caption: {
    fontFamily: f.body,
    fontSize: 12,
    lineHeight: 19,
    color: c.ink,
    marginTop: 19,
  },
  kicker: {
    fontFamily: f.bold,
    fontSize: 10,
    letterSpacing: 1.2,
    lineHeight: 17,
    color: c.ink,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    justifyContent: "space-between",
  },
  eyebrow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    marginBottom: 12,
  },
  cardTitle: {
    fontFamily: f.display,
    fontSize: 21,
    lineHeight: 27,
    color: c.ink,
  },
  webCard: {
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: c.ink,
    padding: 16,
    marginBottom: 20,
  },
  tinyPill: {
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 30,
    paddingHorizontal: 10,
    paddingVertical: 5,
    backgroundColor: c.paper,
  },
  node: {
    height: 49,
    width: 49,
    borderRadius: 99,
    borderColor: c.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  nodeLabel: { fontFamily: f.bold, fontSize: 10, color: c.ink, marginTop: 4 },
  expand: {
    borderTopWidth: 1,
    borderColor: "#AB9BBD",
    paddingTop: 15,
    paddingBottom: 3,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  note: {
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderColor: c.ink,
    marginBottom: 25,
  },
  stack: { gap: 12, marginTop: 17, marginBottom: 23 },
  catCard: {
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 20,
    padding: 18,
  },
  badge: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: c.paper,
    borderWidth: 1,
    borderColor: c.ink,
    alignItems: "center",
    justifyContent: "center",
  },
  future: {
    padding: 20,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 22,
    gap: 10,
    marginTop: 12,
    marginBottom: 10,
  },
  footer: {
    paddingHorizontal: 22,
    paddingTop: 14,
    borderTopWidth: 1,
    borderColor: c.line,
    backgroundColor: c.paper,
  },
  chip: {
    borderWidth: 1,
    borderColor: c.ink,
    paddingHorizontal: 14,
    minHeight: 44,
    paddingVertical: 11,
    borderRadius: 30,
    backgroundColor: c.paper,
    justifyContent: "center",
  },
  chipText: { fontFamily: f.medium, fontSize: 13, color: c.ink },
  selected: { backgroundColor: c.yellow, borderWidth: 2 },
  wrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 9,
    marginTop: 15,
    marginBottom: 23,
  },
  search: {
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 15,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginBottom: 24,
    backgroundColor: c.white,
  },
  categoryHero: {
    padding: 20,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 22,
    flexDirection: "row",
    alignItems: "center",
    gap: 18,
    marginBottom: 27,
  },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  secondary: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 14,
    padding: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  error: {
    fontFamily: f.medium,
    fontSize: 13,
    color: c.error,
    lineHeight: 20,
    marginBottom: 15,
  },
  success: {
    fontFamily: f.medium,
    fontSize: 13,
    color: c.ink,
    marginBottom: 15,
  },
  progress: {
    height: 7,
    backgroundColor: c.line,
    borderRadius: 9,
    overflow: "hidden",
    marginTop: 12,
    marginBottom: 24,
  },
  progressFill: { height: 7, backgroundColor: c.purple },
  questionCard: {
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 22,
    padding: 22,
    gap: 12,
  },
  question: {
    fontFamily: f.display,
    fontSize: 29,
    lineHeight: 37,
    color: c.ink,
  },
  answer: {
    minHeight: 62,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 16,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    backgroundColor: c.white,
  },
  letter: {
    fontFamily: f.bold,
    fontSize: 14,
    color: c.ink,
    backgroundColor: c.paper,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 10,
    width: 31,
    height: 31,
    textAlign: "center",
    lineHeight: 29,
  },
  skip: { alignItems: "center", justifyContent: "center", minHeight: 44 },
  result: {
    padding: 24,
    alignItems: "center",
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 22,
    gap: 12,
    marginBottom: 24,
  },
  resultTitle: { fontFamily: f.display, fontSize: 34, color: c.ink },
  recap: {
    borderWidth: 1,
    borderColor: c.line,
    borderRadius: 16,
    padding: 17,
    gap: 6,
    backgroundColor: c.white,
  },
});
