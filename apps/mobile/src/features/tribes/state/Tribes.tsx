import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Message, Plan, TribeId, tribes, seed } from "../data/tribes";
type Data = { version: 1; messages: Message[]; plans: Plan[] };
const KEY = "vibecheck.tribes-demo.v1";
const Context = createContext<any>(null);
export function TribesProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<Data>(seed),
    [ready, setReady] = useState(false),
    [notice, setNotice] = useState("");
  const current = useRef(data),
    lock = useRef(false);
  const [drafts, setDrafts] = useState<Record<string, any>>({});
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!alive || !raw) return;
        try {
          const x = JSON.parse(raw),
            id = (v: string) => tribes.some((t) => t.id === v);
          if (
            x.version !== 1 ||
            !Array.isArray(x.messages) ||
            !Array.isArray(x.plans) ||
            x.messages.length > 600 ||
            x.plans.length > 200 ||
            !x.messages.every(
              (m: any) =>
                typeof m.id === "string" &&
                id(m.tribe) &&
                ["you", "zoya", "dev"].includes(m.sender) &&
                typeof m.text === "string" &&
                m.text.length <= 500 &&
                Number.isFinite(m.time),
            ) ||
            !x.plans.every(
              (p: any) =>
                typeof p.id === "string" &&
                id(p.tribe) &&
                typeof p.title === "string" &&
                p.title.length <= 80 &&
                typeof p.when === "string" &&
                p.when.length <= 100 &&
                typeof p.place === "string" &&
                p.place.length <= 100 &&
                typeof p.note === "string" &&
                p.note.length <= 400 &&
                typeof p.joined === "boolean" &&
                typeof p.own === "boolean",
            )
          )
            throw Error();
          current.current = x;
          setData(x);
        } catch {
          setNotice(
            "Saved Tribes preview could not be restored. Sample rooms are shown.",
          );
        }
      })
      .catch(() => {
        if (alive)
          setNotice(
            "Could not load local Tribes data. Saving may need a retry.",
          );
      })
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  async function commit(change: (d: Data) => Data) {
    if (!ready || lock.current) throw Error("busy");
    lock.current = true;
    try {
      const next = change(current.current);
      await AsyncStorage.setItem(KEY, JSON.stringify(next));
      current.current = next;
      setData(next);
      setNotice("");
    } finally {
      lock.current = false;
    }
  }
  const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const send = (tribe: TribeId, text: string) =>
    commit((d) => {
      if (
        !text.trim() ||
        text.length > 500 ||
        !tribes.some((t) => t.id === tribe) ||
        d.messages.length >= 600
      )
        throw Error();
      return {
        ...d,
        messages: [
          ...d.messages,
          {
            id: newId(),
            tribe,
            sender: "you",
            text: text.trim(),
            time: Date.now(),
          },
        ],
      };
    });
  const create = async (p: Omit<Plan, "id" | "joined" | "own">) => {
    const id = newId();
    await commit((d) => {
      if (
        d.plans.length >= 200 ||
        !p.title.trim() ||
        !p.when.trim() ||
        !p.place.trim() ||
        p.title.length > 80 ||
        p.when.length > 100 ||
        p.place.length > 100 ||
        p.note.length > 400 ||
        !tribes.some((t) => t.id === p.tribe)
      )
        throw Error();
      return {
        ...d,
        plans: [{ ...p, id, own: true, joined: true }, ...d.plans],
      };
    });
    return id;
  };
  const join = (id: string) =>
    commit((d) => {
      if (!d.plans.some((p) => p.id === id)) throw Error();
      return {
        ...d,
        plans: d.plans.map((p) =>
          p.id === id ? { ...p, joined: !p.joined } : p,
        ),
      };
    });
  return (
    <Context.Provider
      value={{
        ...data,
        ready,
        notice,
        send,
        create,
        join,
        leaveAllPlans: () =>
          commit((d) => ({
            ...d,
            plans: d.plans.map((p) => ({ ...p, joined: false })),
          })),
        drafts,
        setDraft: (key: string, value: any) =>
          setDrafts((d) => ({ ...d, [key]: value })),
      }}
    >
      {children}
    </Context.Provider>
  );
}
export const useTribes = () =>
  useContext(Context) as {
    messages: Message[];
    plans: Plan[];
    ready: boolean;
    notice: string;
    send: (id: TribeId, text: string) => Promise<void>;
    create: (p: Omit<Plan, "id" | "joined" | "own">) => Promise<string>;
    join: (id: string) => Promise<void>;
    leaveAllPlans: () => Promise<void>;
    drafts: Record<string, any>;
    setDraft: (key: string, value: any) => void;
  };
