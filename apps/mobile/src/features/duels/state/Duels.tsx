import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  DuelSession,
  DuelRecord,
  duelCategories,
  duelPack,
  record,
} from "../data/duels";
import { students } from "../../discovery/data/students";
type Data = { version: 1; active: DuelSession | null; history: DuelRecord[] };
const blank: Data = { version: 1, active: null, history: [] };
const KEY = "vibecheck.duels-preview.v1";
function validSession(x: any) {
  return (
    x &&
    typeof x.id === "string" &&
    students.some((s) => s.id === x.peer) &&
    duelCategories.some((c) => c.id === x.category) &&
    Array.isArray(x.mix) &&
    x.mix.every(
      (v: any) =>
        typeof v === "string" &&
        v !== "mix" &&
        duelCategories.some((c) => c.id === v),
    ) &&
    (x.category !== "mix" || x.mix.length >= 2) &&
    ["similarity", "prediction"].includes(x.mode) &&
    ["each", "end"].includes(x.reveal) &&
    typeof x.timed === "boolean" &&
    Number.isFinite(x.created) &&
    Array.isArray(x.answers) &&
    x.answers.length <= 10 &&
    x.answers.every(
      (a: any) =>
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
        a.peerGuess < 4,
    ) &&
    ["question", "reveal", "result"].includes(x.stage) &&
    (x.stage !== "question" || x.answers.length < 10) &&
    (x.stage !== "reveal" || x.answers.length > 0) &&
    (x.stage !== "result" || x.answers.length === 10) &&
    duelPack(x.category, x.mix).length === 10
  );
}
const Context = createContext<any>(null);
export function DuelsProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Data>(blank),
    [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const lock = useRef(false),
    latest = useRef(data);
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!alive || !raw) return;
        const x = JSON.parse(raw);
        if (
          x.version !== 1 ||
          !(x.active === null || validSession(x.active)) ||
          !Array.isArray(x.history) ||
          x.history.length > 30 ||
          !x.history.every(
            (h: any) =>
              h &&
              typeof h.id === "string" &&
              students.some((s) => s.id === h.peer) &&
              duelCategories.some((c) => c.id === h.category) &&
              ["similarity", "prediction"].includes(h.mode) &&
              Number.isFinite(h.created) &&
              Number.isInteger(h.hits) &&
              Number.isInteger(h.total) &&
              h.total >= 0 &&
              h.total <= 20 &&
              h.hits >= 0 &&
              h.hits <= h.total &&
              (h.percent === null
                ? h.total === 0
                : h.percent === Math.round((h.hits / h.total) * 100)),
          )
        )
          throw Error();
        latest.current = x;
        setData(x);
      })
      .catch(() => {
        if (alive)
          setError(
            "Could not restore your duel preview. Start a new duel to try saving again.",
          );
      })
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  async function commit(active: DuelSession) {
    if (lock.current || !ready) return false;
    if (!validSession(active)) return false;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const history =
        active.answers.length === 10
          ? [
              record(active),
              ...latest.current.history.filter((h) => h.id !== active.id),
            ].slice(0, 30)
          : latest.current.history;
      const next: Data = { version: 1, active, history };
      await AsyncStorage.setItem(KEY, JSON.stringify(next));
      latest.current = next;
      setData(next);
      return true;
    } catch {
      setError(
        "Could not save this duel step. Your choices are still here. Try again.",
      );
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <Context.Provider value={{ ...data, ready, busy, error, commit }}>
      {children}
    </Context.Provider>
  );
}
export const useDuels = () =>
  useContext(Context) as Data & {
    ready: boolean;
    busy: boolean;
    error: string;
    commit: (active: DuelSession) => Promise<boolean>;
  };
