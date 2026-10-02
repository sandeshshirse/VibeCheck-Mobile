import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { DNACategory } from "../../vp-control/state/VP";
type Choice = { tags: string[]; answer: number | null };
type Data = Record<string, Choice>;
const KEY = "vibecheck.community-dna.v1";
const C = createContext<any>(null);
function parse(raw: any): Data {
  if (
    raw?.version !== 1 ||
    !raw.choices ||
    Object.keys(raw.choices).length > 12
  )
    throw Error("Invalid choices");
  const out: Data = {};
  for (const [id, x] of Object.entries(raw.choices) as [string, any][]) {
    if (
      !/^custom-[a-z\d-]+$/.test(id) ||
      !Array.isArray(x.tags) ||
      x.tags.length > 8 ||
      x.tags.some((t: any) => typeof t !== "string" || t.length > 24) ||
      !(
        x.answer === null ||
        (Number.isInteger(x.answer) && x.answer >= 0 && x.answer < 4)
      )
    )
      throw Error("Invalid choices");
    out[id] = { tags: [...x.tags], answer: x.answer };
  }
  return out;
}
export function CommunityDNAProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [data, setData] = useState<Data>({}),
    [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const current = useRef(data),
    lock = useRef(false);
  useEffect(() => {
    let live = true;
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw && live) {
          const d = parse(JSON.parse(raw));
          current.current = d;
          setData(d);
        }
      })
      .catch(() => {
        if (live) setError("Saved community DNA choices could not load.");
      })
      .finally(() => {
        if (live) setReady(true);
      });
    return () => {
      live = false;
    };
  }, []);
  async function save(category: DNACategory, choice: Choice) {
    if (lock.current || !ready || !category.published || category.archived)
      return false;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const next = parse({
        version: 1,
        choices: {
          ...current.current,
          [category.id]: {
            tags: choice.tags.filter((t) => category.tags.includes(t)),
            answer: choice.answer,
          },
        },
      });
      await AsyncStorage.setItem(
        KEY,
        JSON.stringify({ version: 1, choices: next }),
      );
      current.current = next;
      setData(next);
      return true;
    } catch {
      setError("Could not save your choices. Your draft is still here.");
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <C.Provider value={{ data, ready, busy, error, save }}>
      {children}
    </C.Provider>
  );
}
export function useCommunityDNA() {
  return useContext(C) as {
    data: Data;
    ready: boolean;
    busy: boolean;
    error: string;
    save: (d: DNACategory, x: Choice) => Promise<boolean>;
  };
}
