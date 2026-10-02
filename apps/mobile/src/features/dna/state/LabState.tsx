import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { AccessibilityInfo } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { categories, LabState, Entry } from "../data/lab";
const KEY = "vibecheck.dna-preview.v1";
const Context = createContext<any>(null);
export function LabProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<LabState>({}),
    [ready, setReady] = useState(false),
    [storageNotice, setNotice] = useState(""),
    [systemReduced, setSystemReduced] = useState(false),
    [pauseMotion, setPauseMotion] = useState(false);
  const [history, setHistory] = useState<
    { id: string; category: string; time: number; entry: Entry }[]
  >([]);
  const historyRef = useRef(history);
  const current = useRef(data);
  const lock = useRef(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then(
      (v) => alive && setSystemReduced(v),
    );
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setSystemReduced,
    );
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!alive || !raw) return;
        try {
          const saved = JSON.parse(raw);
          const valid: LabState = {};
          for (const cat of categories) {
            const e = saved[cat.id];
            if (
              e &&
              Array.isArray(e.tags) &&
              e.tags.length <= 6 &&
              e.tags.every((t: string) => cat.tags.includes(t)) &&
              Number.isInteger(e.level) &&
              e.level >= 0 &&
              e.level <= 2 &&
              Number.isInteger(e.cursor) &&
              e.cursor >= 0 &&
              e.cursor <= 3 &&
              e.answers &&
              typeof e.answers === "object" &&
              Object.entries(e.answers).every(([id, a]) =>
                cat.questions.some(
                  (q) => q.id === id && q.options.includes(a as string),
                ),
              )
            )
              valid[cat.id] = e;
          }
          const h = Array.isArray(saved.__history)
            ? saved.__history
                .filter((v: any) => {
                  const cat = categories.find((c) => c.id === v?.category),
                    e = v?.entry;
                  return (
                    cat &&
                    typeof v.id === "string" &&
                    Number.isFinite(v.time) &&
                    e &&
                    Array.isArray(e.tags) &&
                    e.tags.length <= 6 &&
                    e.tags.every((t: any) => cat.tags.includes(t)) &&
                    Number.isInteger(e.level) &&
                    e.level >= 0 &&
                    e.level <= 2 &&
                    Number.isInteger(e.cursor) &&
                    e.cursor >= 0 &&
                    e.cursor <= 3 &&
                    e.answers &&
                    typeof e.answers === "object" &&
                    Object.entries(e.answers).every(([id, answer]) =>
                      cat.questions.some(
                        (q) =>
                          q.id === id && q.options.includes(answer as string),
                      ),
                    )
                  );
                })
                .slice(0, 20)
            : [];
          historyRef.current = h;
          setHistory(h);
          current.current = valid;
          setData(valid);
        } catch {
          setNotice(
            "Saved DNA could not be read. Start a fresh local preview.",
          );
        }
      })
      .catch(
        () =>
          alive &&
          setNotice("Local storage is unavailable. Saving may not work."),
      )
      .finally(() => alive && setReady(true));
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  async function save(id: string, entry: Entry) {
    if (lock.current) throw Error("A save is already in progress.");
    lock.current = true;
    try {
      const next = { ...current.current, [id]: entry };
      await AsyncStorage.setItem(
        KEY,
        JSON.stringify({ ...next, __history: historyRef.current }),
      );
      current.current = next;
      setData(next);
    } finally {
      lock.current = false;
    }
  }
  async function retake(id: string) {
    if (!ready || lock.current) throw Error();
    const cat = categories.find((c) => c.id === id);
    if (!cat) throw Error();
    lock.current = true;
    try {
      const previous = current.current[id];
      const next = {
        ...current.current,
        [id]: {
          tags: previous?.tags || [],
          level: previous?.level || 0,
          answers: {},
          cursor: 0,
        },
      };
      const h = previous
        ? [
            {
              id: `retake-${Date.now()}`,
              category: id,
              time: Date.now(),
              entry: previous,
            },
            ...historyRef.current,
          ].slice(0, 20)
        : historyRef.current;
      await AsyncStorage.setItem(
        KEY,
        JSON.stringify({ ...next, __history: h }),
      );
      historyRef.current = h;
      setHistory(h);
      current.current = next;
      setData(next);
    } finally {
      lock.current = false;
    }
  }
  return (
    <Context.Provider
      value={{
        data,
        ready,
        save,
        retake,
        history,
        storageNotice,
        systemReduced,
        pauseMotion,
        setPauseMotion,
        reduced: systemReduced || pauseMotion,
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useLab = () =>
  useContext(Context) as {
    data: LabState;
    ready: boolean;
    save: (id: string, e: Entry) => Promise<void>;
    retake: (id: string) => Promise<void>;
    history: { id: string; category: string; time: number; entry: Entry }[];
    storageNotice: string;
    systemReduced: boolean;
    pauseMotion: boolean;
    setPauseMotion: (v: boolean) => void;
    reduced: boolean;
  };
