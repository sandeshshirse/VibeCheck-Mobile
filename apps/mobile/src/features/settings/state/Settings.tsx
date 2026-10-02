import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { students } from "../../discovery/data/students";
import { tribes } from "../../tribes/data/tribes";
export type Audience =
  "Everyone" | "My college" | "Friends" | "Only me" | "Nobody";
export type SettingsData = {
  version: 1;
  profileAudience: Audience;
  showAge: boolean;
  locationAudience: Audience;
  lastSeenAudience: Audience;
  tribesAudience: Audience;
  requestAudience: Audience;
  chatAudience: Audience;
  discoverable: boolean;
  notifications: Record<string, boolean>;
  quiet: { enabled: boolean; start: string; end: string; days: number[] };
  blocked: string[];
  muted: string[];
  hiddenWords: string[];
  filterWords: boolean;
  tribeNotifications: Record<
    string,
    { announcements: boolean; updates: boolean; muted: boolean }
  >;
  searches: string[];
  reminder: number;
  autoplay: boolean;
  dataSaver: boolean;
};
export const defaults = (): SettingsData => ({
  version: 1,
  profileAudience: "My college",
  showAge: false,
  locationAudience: "Friends",
  lastSeenAudience: "Only me",
  tribesAudience: "Friends",
  requestAudience: "My college",
  chatAudience: "Friends",
  discoverable: true,
  notifications: {
    requests: true,
    messages: true,
    tribes: true,
    matches: true,
    mentions: true,
    email: false,
    sounds: false,
    duels: true,
    plans: true,
    previews: false,
  },
  quiet: {
    enabled: false,
    start: "22:00",
    end: "07:00",
    days: [0, 1, 2, 3, 4, 5, 6],
  },
  blocked: [],
  muted: [],
  hiddenWords: [],
  filterWords: true,
  tribeNotifications: Object.fromEntries(
    tribes.map((t) => [
      t.id,
      { announcements: true, updates: true, muted: false },
    ]),
  ),
  searches: [],
  reminder: 0,
  autoplay: false,
  dataSaver: false,
});
const KEY = "vibecheck.settings-preview.v1";
const audiences = ["Everyone", "My college", "Friends", "Only me", "Nobody"];
export function validSettings(x: any): x is SettingsData {
  return (
    x &&
    x.version === 1 &&
    [
      "profileAudience",
      "locationAudience",
      "lastSeenAudience",
      "tribesAudience",
      "requestAudience",
      "chatAudience",
    ].every((k) => audiences.includes(x[k])) &&
    ["showAge", "discoverable", "filterWords", "autoplay", "dataSaver"].every(
      (k) => typeof x[k] === "boolean",
    ) &&
    x.notifications &&
    Object.keys(defaults().notifications).every(
      (k) => typeof x.notifications[k] === "boolean",
    ) &&
    x.quiet &&
    typeof x.quiet.enabled === "boolean" &&
    [x.quiet.start, x.quiet.end].every(
      (v) => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v),
    ) &&
    x.quiet.start !== x.quiet.end &&
    Array.isArray(x.quiet.days) &&
    x.quiet.days.length > 0 &&
    x.quiet.days.length <= 7 &&
    new Set(x.quiet.days).size === x.quiet.days.length &&
    x.quiet.days.every((v: any) => Number.isInteger(v) && v >= 0 && v <= 6) &&
    ["blocked", "muted"].every(
      (k) =>
        Array.isArray(x[k]) &&
        x[k].length <= 4 &&
        new Set(x[k]).size === x[k].length &&
        x[k].every((id: any) => students.some((s) => s.id === id)),
    ) &&
    Array.isArray(x.hiddenWords) &&
    x.hiddenWords.length <= 20 &&
    x.hiddenWords.every(
      (v: any) =>
        typeof v === "string" && v.trim().length >= 2 && v.length <= 30,
    ) &&
    x.tribeNotifications &&
    tribes.every(
      (t) =>
        x.tribeNotifications[t.id] &&
        ["announcements", "updates", "muted"].every(
          (k) => typeof x.tribeNotifications[t.id][k] === "boolean",
        ),
    ) &&
    Array.isArray(x.searches) &&
    x.searches.length <= 8 &&
    x.searches.every((v: any) => typeof v === "string" && v.length <= 60) &&
    [0, 15, 30, 60].includes(x.reminder)
  );
}
type ContextValue = {
  prefs: SettingsData;
  ready: boolean;
  busy: boolean;
  error: string;
  status: string;
  announce: (text: string) => void;
  update: (
    change: (x: SettingsData) => SettingsData,
    notice?: string,
  ) => Promise<boolean>;
};
const Context = createContext<ContextValue | null>(null);
export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [prefs, setPrefs] = useState(defaults),
    [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [status, setStatus] = useState("");
  const current = useRef(prefs),
    lock = useRef(false);
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!alive || !raw) return;
        const x = JSON.parse(raw);
        if (!validSettings(x)) throw Error();
        current.current = x;
        setPrefs(x);
      })
      .catch(() => {
        if (alive)
          setError(
            "Could not restore settings. Defaults are shown; try saving again.",
          );
      })
      .finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);
  async function update(
    change: (x: SettingsData) => SettingsData,
    notice = "Saved on this device.",
  ) {
    if (!ready || lock.current) return false;
    lock.current = true;
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const next = change(current.current);
      if (!validSettings(next)) throw Error();
      await AsyncStorage.setItem(KEY, JSON.stringify(next));
      current.current = next;
      setPrefs(next);
      setStatus(notice);
      return true;
    } catch {
      setError(
        "Could not save settings. Your previous choice is unchanged. Try again.",
      );
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <Context.Provider
      value={{ prefs, ready, busy, error, status, update, announce: setStatus }}
    >
      {children}
    </Context.Provider>
  );
}
export const useSettings = () => useContext(Context)!;
