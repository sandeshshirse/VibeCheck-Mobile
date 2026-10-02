import React, { useEffect, useRef, useState } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Frame } from "../../dna/screens/LabScreens";
import {
  Action,
  PrimaryAction,
  Heading,
} from "../../../shared/components/Primitives";
import {
  Avatar,
  Icon,
  StudentAvatar,
} from "../../../shared/components/Artwork";
import { useConnections } from "../../connections/state/Connections";
import { categories } from "../../dna/data/lab";
import { students } from "../../discovery/data/students";
import { Answer, Mode, pack, score } from "../data/rounds";
import { colors as c, fonts as f } from "../../../shared/theme/tokens";
type Session = {
  version: 1;
  mode: Mode;
  stage: "lobby" | "question" | "waiting" | "result" | "compare";
  answers: Answer[];
  pending: Answer | null;
};
const initial: Session = {
  version: 1,
  mode: "similarity",
  stage: "lobby",
  answers: [],
  pending: null,
};
export function RoundPlayScreen({ navigation, route }: any) {
  const { mutual, ready: connectionsReady } = useConnections();
  const student = students.find((s) => s.id === route.params?.id);
  const category = categories.find((s) => s.id === route.params?.category);
  const questions = pack(category?.id || "");
  const key = `vibecheck.round-demo.v1.${student?.id}.${category?.id}`;
  const [session, setSession] = useState<Session>(initial),
    [ready, setReady] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [self, setSelf] = useState<number | null>(null),
    [guess, setGuess] = useState<number | null>(null);
  const lock = useRef(false);
  useEffect(() => {
    let alive = true;
    setReady(false);
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (!alive) return;
        if (raw) {
          try {
            const x = JSON.parse(raw);
            const validAnswer = (a: any) =>
              a &&
              (a.self === null ||
                (Number.isInteger(a.self) && a.self >= 0 && a.self < 4)) &&
              (a.guess === null ||
                (Number.isInteger(a.guess) && a.guess >= 0 && a.guess < 4)) &&
              Number.isInteger(a.peer) &&
              a.peer >= 0 &&
              a.peer < 4 &&
              Number.isInteger(a.peerGuess) &&
              a.peerGuess >= 0 &&
              a.peerGuess < 4;
            if (
              x.version !== 1 ||
              !["similarity", "prediction"].includes(x.mode) ||
              !Array.isArray(x.answers) ||
              x.answers.length > 10 ||
              !x.answers.every(validAnswer) ||
              !["lobby", "question", "waiting", "result", "compare"].includes(
                x.stage,
              ) ||
              (x.stage === "waiting" && !validAnswer(x.pending)) ||
              (["result", "compare"].includes(x.stage) &&
                x.answers.length !== 10) ||
              (["question", "waiting"].includes(x.stage) &&
                x.answers.length >= 10)
            )
              throw Error();
            setSession(x);
          } catch {
            setError(
              "Saved demo could not be restored. Start a fresh round below.",
            );
          }
        }
      })
      .catch(() => {
        if (alive)
          setError(
            "Could not load the demo. You can retry saving when you start.",
          );
      })
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, [key]);
  async function commit(next: Session) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      await AsyncStorage.setItem(key, JSON.stringify(next));
      setSession(next);
      setSelf(null);
      setGuess(null);
    } catch {
      setError(
        "Could not save this step. Your choices are still here. Try again.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const index = session.answers.length,
    q = questions[index];
  const peerName = student?.name.split(" ")[0] || "Friend";
  const completed = ["result", "compare"].includes(session.stage);
  const result = score(session.answers, session.mode);
  const lockAnswer = (skip = false) =>
    commit({
      ...session,
      stage: "waiting",
      pending: {
        self: skip ? null : self,
        guess: skip ? null : guess,
        peer: (index + (student?.avatar || 0)) % 4,
        peerGuess: (index + 1) % 4,
      },
    });
  const finishStep = () => {
    if (!session.pending) return;
    const answers = [...session.answers, session.pending];
    commit({
      ...session,
      answers,
      pending: null,
      stage: answers.length === 10 ? "result" : "question",
    });
  };
  if (!ready || !connectionsReady)
    return (
      <Frame navigation={navigation} title="LOADING YOUR ROUND.">
        <ActivityIndicator color={c.purple} />
      </Frame>
    );
  if (
    !student ||
    !category ||
    questions.length !== 10 ||
    !mutual.includes(student.id)
  )
    return (
      <Frame navigation={navigation} title="A MUTUAL HELLO FIRST.">
        <Text style={s.body}>
          Choose an available category with a mutual friend.
        </Text>
        <PrimaryAction
          label="See my mutual friends"
          onPress={() => navigation.popTo("Friends")}
        />
      </Frame>
    );
  const options = (
    value: number | null,
    set: (v: number) => void,
    prefix: string,
  ) => (
    <View style={s.stack}>
      {q?.options.map((option, i) => (
        <Action
          key={option}
          label={`${prefix}: ${option}`}
          selected={value === i}
          disabled={busy}
          onPress={() => set(i)}
          style={[s.option, value === i && { backgroundColor: c.yellow }]}
        >
          <Text style={s.body}>{option}</Text>
          <Icon name={value === i ? "check" : "arrow"} size={18} />
        </Action>
      ))}
    </View>
  );
  return (
    <Frame
      navigation={navigation}
      brand="VIBECHECK / OUR VIBE"
      title={
        session.stage === "lobby"
          ? "TWO MINDS.\nONE WAVELENGTH."
          : completed
            ? "THE REVEAL.\nYOUR KIND OF CHAOS."
            : session.stage === "waiting"
              ? "LOCKED IN.\nNO SPOILERS."
              : "SAME QUESTION.\nYOUR OWN ANSWER."
      }
      subtitle={
        completed
          ? `${category.title} · ${session.mode === "similarity" ? "Same Wavelength" : "Know Your Friend"}`
          : `${category.title} with ${peerName}`
      }
      footer={
        session.stage === "lobby" ? (
          <PrimaryAction
            label={busy ? "Saving…" : "Simulate friend accepting"}
            disabled={busy}
            onPress={() => commit({ ...session, stage: "question" })}
          />
        ) : session.stage === "question" ? (
          <PrimaryAction
            label={busy ? "Saving…" : "Lock my answer"}
            disabled={
              busy ||
              self === null ||
              (session.mode === "prediction" && guess === null)
            }
            onPress={() => lockAnswer()}
          />
        ) : session.stage === "waiting" ? (
          <PrimaryAction
            label={
              busy
                ? "Saving…"
                : index === 9
                  ? "Simulate lock & reveal"
                  : "Simulate friend locking answer"
            }
            disabled={busy}
            onPress={finishStep}
          />
        ) : (
          <PrimaryAction
            label="Back to my mutuals"
            onPress={() => navigation.popTo("Friends")}
          />
        )
      }
    >
      <View style={s.note}>
        <Text style={s.small}>
          LOCAL DEMO · {peerName} is simulated. No invitation is sent.
        </Text>
      </View>
      {error && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      <View style={s.pair}>
        <Avatar variant={0} size={66} />
        <View style={{ alignItems: "center", gap: 8 }}>
          <Icon name="dna" size={36} />
          <Text style={s.small}>YOU + {peerName.toUpperCase()}</Text>
        </View>
        <StudentAvatar variant={student.avatar} size={66} />
      </View>
      {session.stage === "lobby" && (
        <>
          <Heading>Pick your round</Heading>
          {(["similarity", "prediction"] as Mode[]).map((mode) => (
            <Action
              key={mode}
              label={
                mode === "similarity" ? "Same Wavelength" : "Know Your Friend"
              }
              selected={session.mode === mode}
              disabled={busy}
              onPress={() => setSession({ ...session, mode })}
              style={[
                s.card,
                {
                  backgroundColor: session.mode === mode ? c.lavender : c.paper,
                },
              ]}
            >
              <Text style={s.heading}>
                {mode === "similarity" ? "Same Wavelength" : "Know Your Friend"}
              </Text>
              <Text style={s.body}>
                {mode === "similarity"
                  ? "Answer about yourself. Compare your preferences."
                  : "Answer about yourself, then predict your friend. Compare both directions."}
              </Text>
              <Text style={s.small}>
                {session.mode === mode ? "Selected ✓" : "Tap to choose"}
              </Text>
            </Action>
          ))}
          <View style={[s.card, { backgroundColor: c.mint }]}>
            <Heading>Your answers stay under wraps</Heading>
            <Text style={s.body}>
              10 questions. Move together after both lock. No choices revealed
              until the end. Skips are excluded from scoring.
            </Text>
            <Text style={s.body}>
              The demo controls your simulated friend. Real multiplayer privacy
              needs the backend.
            </Text>
          </View>
        </>
      )}
      {["question", "waiting"].includes(session.stage) && (
        <>
          <Text accessibilityLiveRegion="polite" style={s.small}>
            QUESTION {index + 1} / 10 ·{" "}
            {session.mode === "similarity"
              ? "SAME WAVELENGTH"
              : "KNOW YOUR FRIEND"}
          </Text>
          <View style={s.progress}>
            {questions.map((_, i) => (
              <View
                key={i}
                style={[
                  s.dot,
                  {
                    backgroundColor:
                      i < index ? c.purple : i === index ? c.yellow : c.line,
                  },
                ]}
              />
            ))}
          </View>
        </>
      )}
      {session.stage === "question" && q && (
        <>
          <View
            key={q.id}
            style={[s.card, { backgroundColor: category.color }]}
          >
            <Text accessibilityRole="header" style={s.heading}>
              {q.prompt}
            </Text>
            <Text style={s.body}>{q.aside}</Text>
          </View>
          <Heading>My answer</Heading>
          {options(self, setSelf, "My answer")}
          {session.mode === "prediction" && (
            <>
              <Heading>I think {peerName} would choose…</Heading>
              {options(guess, setGuess, "My prediction")}
            </>
          )}
          <Action
            label="Skip this question"
            disabled={busy}
            onPress={() => lockAnswer(true)}
            style={s.option}
          >
            <Text style={s.small}>Skip this question · not scored</Text>
          </Action>
          <Text style={s.small}>
            Choose freely. Locking saves this answer; it cannot be edited
            afterwards.
          </Text>
        </>
      )}
      {session.stage === "waiting" && (
        <View
          style={[
            s.card,
            { backgroundColor: c.lavender, alignItems: "center" },
          ]}
        >
          <Icon name="moon" size={62} />
          <Text style={s.heading}>{peerName} is still thinking</Text>
          <Text accessibilityLiveRegion="polite" style={s.body}>
            Your {session.pending?.self === null ? "skip" : "answer"} is locked.
          </Text>
          <Text style={s.body}>
            No hints. No peeking. Their choice stays hidden until question ten.
          </Text>
          <Text style={s.small}>
            Use the demo control below to simulate their lock. You can leave and
            resume this step.
          </Text>
        </View>
      )}
      {completed && (
        <>
          <View
            style={[
              s.card,
              { backgroundColor: c.yellow, alignItems: "center" },
            ]}
          >
            <Icon name="star" size={45} />
            <Text style={s.score}>
              {result.percent === null ? "—" : `${result.percent}%`}
            </Text>
            <Text style={s.heading}>
              {session.mode === "similarity"
                ? "Same Wavelength"
                : "Mutual prediction accuracy"}
            </Text>
            <Text style={s.body}>
              {result.hits} / {result.total}{" "}
              {session.mode === "similarity"
                ? "comparable answers match"
                : "predictions correct"}
            </Text>
            <Text style={s.small}>
              {result.total === 0
                ? "No comparable answers. Try a round without skipping."
                : "A playful result for this pack, not a measure of your friendship."}
            </Text>
          </View>
          <View style={[s.card, { backgroundColor: c.mint }]}>
            <Text style={s.heading}>
              Different answers. Good conversations.
            </Text>
            <Text style={s.body}>
              Ask “what made you pick that?” Your differences can be the best
              part of the round.
            </Text>
          </View>
          <Action
            label={
              session.stage === "compare"
                ? "Hide answer comparison"
                : "Compare our answers"
            }
            onPress={() =>
              setSession({
                ...session,
                stage: session.stage === "compare" ? "result" : "compare",
              })
            }
            style={s.option}
          >
            <Text style={s.body}>
              {session.stage === "compare"
                ? "Hide answer comparison"
                : "Compare our answers"}
            </Text>
            <Icon name="arrow" size={20} />
          </Action>
          {session.stage === "compare" &&
            session.answers.map((a, i) => (
              <View key={questions[i].id} style={s.card}>
                <Text style={s.heading}>
                  {i + 1}. {questions[i].prompt}
                </Text>
                <Text style={s.body}>
                  You:{" "}
                  {a.self === null ? "Skipped" : questions[i].options[a.self]}
                </Text>
                <Text style={s.body}>
                  {peerName}: {questions[i].options[a.peer]}
                </Text>
                {session.mode === "prediction" && (
                  <>
                    <Text style={s.small}>
                      Your prediction:{" "}
                      {a.guess === null
                        ? "Skipped"
                        : questions[i].options[a.guess]}
                    </Text>
                    <Text style={s.small}>
                      {peerName}'s simulated prediction:{" "}
                      {questions[i].options[a.peerGuess]}
                    </Text>
                  </>
                )}
              </View>
            ))}
          <Text style={s.small}>
            Private demo result · college leaderboard comes later. Nothing is
            published.
          </Text>
          <PrimaryAction
            label={busy ? "Saving…" : "Start another demo round"}
            disabled={busy}
            onPress={() => commit(initial)}
          />
        </>
      )}
    </Frame>
  );
}
const s = StyleSheet.create({
  body: { fontFamily: f.body, fontSize: 14, lineHeight: 22, color: c.ink },
  small: { fontFamily: f.medium, fontSize: 12, lineHeight: 19, color: c.ink },
  heading: {
    fontFamily: f.display,
    fontSize: 25,
    lineHeight: 33,
    color: c.ink,
  },
  score: { fontFamily: f.display, fontSize: 72, color: c.ink },
  error: {
    fontFamily: f.body,
    fontSize: 14,
    lineHeight: 22,
    color: c.error,
    marginBottom: 16,
  },
  note: {
    padding: 13,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 14,
    backgroundColor: c.yellow,
    marginBottom: 20,
  },
  pair: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    padding: 14,
    marginBottom: 25,
  },
  card: {
    padding: 20,
    gap: 12,
    borderWidth: 1.5,
    borderColor: c.ink,
    borderRadius: 22,
    marginBottom: 20,
  },
  option: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: c.ink,
    borderRadius: 14,
    padding: 15,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 12,
    marginBottom: 10,
  },
  stack: { marginBottom: 18 },
  progress: { flexDirection: "row", gap: 5, marginTop: 12, marginBottom: 22 },
  dot: { flex: 1, height: 8, borderRadius: 4 },
});
