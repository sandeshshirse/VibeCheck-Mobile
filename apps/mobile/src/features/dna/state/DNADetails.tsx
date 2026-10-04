import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { CatalogueProvider } from "./CatalogueState";
export const qualities = [
  "Creativity",
  "Empathy",
  "Logic",
  "Ambition",
  "Humour",
  "Adventure",
] as const;
export type Quality = (typeof qualities)[number];
export type Ratings = Partial<Record<Quality, number>>;
export const ratingLabels = [
  "Less like me",
  "A little like me",
  "Sometimes me",
  "Often me",
  "Very like me",
];
type Data = { version: 1; ratings: Ratings; updated: number | null };
const empty: Data = { version: 1, ratings: {}, updated: null };
const KEY = "vibecheck.dna-self-description.v1";
const Context = createContext<any>(null);
export function DNADetailsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [data, setData] = useState<Data>(empty),
    [ready, setReady] = useState(false),
    [notice, setNotice] = useState("");
  const lock = useRef(false);
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!alive || !raw) return;
        const x = JSON.parse(raw);
        if (
          x.version !== 1 ||
          !x.ratings ||
          typeof x.ratings !== "object" ||
          !Object.entries(x.ratings).every(
            ([k, v]) =>
              qualities.includes(k as Quality) &&
              Number.isInteger(v) &&
              Number(v) >= 0 &&
              Number(v) <= 4,
          ) ||
          (x.updated !== null && !Number.isFinite(x.updated))
        )
          throw Error();
        setData(x);
      })
      .catch(() => {
        if (alive)
          setNotice(
            "Could not restore self-descriptions. You can add them again.",
          );
      })
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  async function save(ratings: Ratings) {
    if (!ready || lock.current) throw Error();
    lock.current = true;
    try {
      const next: Data = { version: 1, ratings, updated: Date.now() };
      await AsyncStorage.setItem(KEY, JSON.stringify(next));
      setData(next);
      setNotice("");
    } finally {
      lock.current = false;
    }
  }
  return (
    <Context.Provider value={{ ...data, ready, notice, save }}>
      <CatalogueProvider>{children}</CatalogueProvider>
    </Context.Provider>
  );
}
export const useDNADetails = () =>
  useContext(Context) as Data & {
    ready: boolean;
    notice: string;
    save: (r: Ratings) => Promise<void>;
  };
