import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
export const ADMIN_KEY = "vibecheck.admin-preview.v1";
export const permissions = [
  "Manage Members",
  "Verify Users",
  "Create Announcements",
  "Create Polls",
  "View Analytics",
  "Manage Groups",
  "Edit Branding",
] as const;
export type RequestItem = {
  id: string;
  name: string;
  branch: string;
  status: "pending" | "approved" | "rejected";
  reason: string;
};
export type BrandConfig = {
  name: string;
  tagline: string;
  logo: string;
  preset: string;
  icon: string;
  primary: string;
  secondary: string;
  accent: string;
  mode: "Light" | "Dark";
  style: "Bold" | "Soft" | "Minimal";
};
export type GroupPrefs = {
  icon: string;
  description: string;
  category: string;
  postAudience: string;
  inviteAudience: string;
  approval: boolean;
  mute: boolean;
  members: string[];
};
export type CampusEvent = {
  id: string;
  group: string;
  title: string;
  date: string;
  venue: string;
};
export const brandDefaults: BrandConfig = {
  name: "",
  tagline: "One campus. Infinite vibes.",
  logo: "",
  preset: "shield",
  icon: "shield",
  primary: "#7152A3",
  secondary: "#DCEACF",
  accent: "#FFD64B",
  mode: "Light",
  style: "Bold",
};
function validBrand(d: any): BrandConfig {
  if (
    !d ||
    typeof d.name !== "string" ||
    d.name.length > 90 ||
    typeof d.tagline !== "string" ||
    d.tagline.length > 80 ||
    typeof d.logo !== "string" ||
    d.logo.length > 1500000 ||
    (d.logo && !/^data:image\/(png|jpeg|webp);base64,/.test(d.logo)) ||
    !["shield", "laurel", "book", "torch", "lion", "columns", "tree"].includes(
      d.preset,
    ) ||
    !["shield", "peace", "bolt", "heart"].includes(d.icon) ||
    !["Light", "Dark"].includes(d.mode) ||
    !["Bold", "Soft", "Minimal"].includes(d.style) ||
    [d.primary, d.secondary, d.accent].some((v) => !/^#[a-f\d]{6}$/i.test(v))
  )
    throw Error("Invalid brand draft");
  return Object.fromEntries(
    Object.keys(brandDefaults).map((k) => [k, d[k]]),
  ) as BrandConfig;
}
export type AdminData = {
  version: 1;
  name: string;
  handle: string;
  description: string;
  type: string;
  logo: string;
  primary: string;
  secondary: string;
  accent: string;
  access: boolean[];
  requests: RequestItem[];
  removed: string[];
  announcements: { title: string; body: string }[];
  polls: { question: string; options: string[] }[];
  zones: string[];
  tags: { name: string; status: string }[];
  ready: boolean;
  tagline: string;
  preset: string;
  icon: string;
  mode: BrandConfig["mode"];
  style: BrandConfig["style"];
  brandDraft: BrandConfig | null;
  brandPublishedAt: number;
  groupPrefs: Record<string, GroupPrefs>;
  events: CampusEvent[];
};
const initial: AdminData = {
  version: 1,
  name: "",
  handle: "",
  description: "",
  type: "College",
  logo: "",
  primary: "#7152A3",
  secondary: "#DCEACF",
  accent: "#FFD64B",
  access: permissions.map(() => true),
  requests: [
    {
      id: "sample-1",
      name: "Aarohi Patil",
      branch: "Computer Engineering",
      status: "pending",
      reason: "",
    },
    {
      id: "sample-2",
      name: "Kabir Shah",
      branch: "Information Technology",
      status: "pending",
      reason: "",
    },
  ],
  removed: [],
  announcements: [],
  polls: [],
  zones: [
    "Travel",
    "Movies & Stand-up",
    "Study",
    "Campus Gossip",
    "Coding",
    "Sports & Gaming",
  ],
  tags: [{ name: "Astronomy", status: "pending" }],
  ready: false,
  tagline: brandDefaults.tagline,
  preset: "shield",
  icon: "shield",
  mode: "Light",
  style: "Bold",
  brandDraft: null,
  brandPublishedAt: 0,
  groupPrefs: {},
  events: [],
};
function validate(x: any): AdminData {
  if (x?.version !== 1 || typeof x.ready !== "boolean")
    throw Error("Invalid admin record");
  for (const k of [
    "name",
    "handle",
    "description",
    "type",
    "logo",
    "primary",
    "secondary",
    "accent",
  ])
    if (
      typeof x[k] !== "string" ||
      x[k].length > (k === "logo" ? 1500000 : 400)
    )
      throw Error("Invalid branding");
  if (x.logo && !/^data:image\/(png|jpeg|webp);base64,/.test(x.logo))
    throw Error("Invalid logo");
  for (const k of ["primary", "secondary", "accent"])
    if (!/^#[a-f\d]{6}$/i.test(x[k])) throw Error("Invalid color");
  if (
    !Array.isArray(x.access) ||
    x.access.length !== 7 ||
    x.access.some((v: any) => typeof v !== "boolean")
  )
    throw Error("Invalid access");
  if (
    !Array.isArray(x.requests) ||
    x.requests.length !== 2 ||
    x.requests.some(
      (r: any, i: number) =>
        r.id !== initial.requests[i].id ||
        !["pending", "approved", "rejected"].includes(r.status) ||
        typeof r.reason !== "string" ||
        r.reason.length > 200,
    )
  )
    throw Error("Invalid queue");
  if (
    !Array.isArray(x.removed) ||
    x.removed.some((v: any) => !["sample-1", "sample-2"].includes(v))
  )
    throw Error("Invalid members");
  if (
    !Array.isArray(x.announcements) ||
    x.announcements.length > 30 ||
    x.announcements.some(
      (v: any) =>
        typeof v.title !== "string" ||
        v.title.length > 80 ||
        typeof v.body !== "string" ||
        v.body.length > 400,
    )
  )
    throw Error("Invalid announcement");
  if (
    !Array.isArray(x.polls) ||
    x.polls.length > 30 ||
    x.polls.some(
      (v: any) =>
        typeof v.question !== "string" ||
        v.question.length > 100 ||
        !Array.isArray(v.options) ||
        v.options.length !== 2 ||
        v.options.some((o: any) => typeof o !== "string" || o.length > 80),
    )
  )
    throw Error("Invalid poll");
  if (
    !Array.isArray(x.zones) ||
    x.zones.length > 20 ||
    x.zones.some((v: any) => typeof v !== "string" || v.length > 40) ||
    !Array.isArray(x.tags) ||
    x.tags.length !== 1 ||
    !["pending", "approved", "rejected"].includes(x.tags[0].status)
  )
    throw Error("Invalid groups");
  const extra = validBrand({
    ...brandDefaults,
    name: x.name,
    logo: x.logo,
    primary: x.primary,
    secondary: x.secondary,
    accent: x.accent,
    tagline: x.tagline ?? brandDefaults.tagline,
    preset: x.preset ?? "shield",
    icon: x.icon ?? "shield",
    mode: x.mode ?? "Light",
    style: x.style ?? "Bold",
  });
  const prefs: Record<string, GroupPrefs> = {};
  for (const [id, p] of Object.entries(x.groupPrefs ?? {}) as [string, any][]) {
    if (
      !/^(campus|topic-\d+)$/.test(id) ||
      typeof p.description !== "string" ||
      p.description.length > 160 ||
      !["College community", "Department", "Club", "Interest group"].includes(
        p.category,
      ) ||
      !["VPs only", "VPs & moderators", "All members"].includes(
        p.postAudience,
      ) ||
      !["VPs only", "VPs & moderators", "All members"].includes(
        p.inviteAudience,
      ) ||
      typeof p.approval !== "boolean" ||
      typeof p.mute !== "boolean" ||
      !Array.isArray(p.members) ||
      p.members.length > 50 ||
      p.members.some((id: any) => typeof id !== "string" || id.length > 60)
    )
      throw Error("Invalid group preferences");
    if (
      p.icon !== undefined &&
      ![
        "shield",
        "book",
        "torch",
        "columns",
        "tree",
        "lion",
        "laurel",
      ].includes(p.icon)
    )
      throw Error("Invalid group icon");
    prefs[id] = {
      icon: p.icon ?? "book",
      description: p.description,
      category: p.category,
      postAudience: p.postAudience,
      inviteAudience: p.inviteAudience,
      approval: p.approval,
      mute: p.mute,
      members: [...new Set(p.members)] as string[],
    };
  }
  const events = x.events ?? [];
  if (
    !Array.isArray(events) ||
    events.length > 30 ||
    events.some(
      (e: any) =>
        typeof e.id !== "string" ||
        e.id.length > 60 ||
        !/^(campus|topic-\d+)$/.test(e.group) ||
        typeof e.title !== "string" ||
        e.title.length > 80 ||
        typeof e.date !== "string" ||
        e.date.length > 60 ||
        typeof e.venue !== "string" ||
        e.venue.length > 100,
    )
  )
    throw Error("Invalid events");
  return {
    version: 1,
    tagline: extra.tagline,
    preset: extra.preset,
    icon: extra.icon,
    mode: extra.mode,
    style: extra.style,
    brandDraft: x.brandDraft ? validBrand(x.brandDraft) : null,
    brandPublishedAt: Number.isFinite(x.brandPublishedAt)
      ? x.brandPublishedAt
      : 0,
    groupPrefs: prefs,
    events: events.map((e: any) => ({
      id: e.id,
      group: e.group,
      title: e.title,
      date: e.date,
      venue: e.venue,
    })),
    name: x.name,
    handle: x.handle,
    description: x.description,
    type: x.type,
    logo: x.logo,
    primary: x.primary,
    secondary: x.secondary,
    accent: x.accent,
    access: [...x.access],
    removed: [...x.removed],
    announcements: x.announcements.map((v: any) => ({
      title: v.title,
      body: v.body,
    })),
    polls: x.polls.map((v: any) => ({
      question: v.question,
      options: [...v.options],
    })),
    zones: [...x.zones],
    ready: x.ready,
    requests: x.requests.map((r: any, i: number) => ({
      ...initial.requests[i],
      status: r.status,
      reason: r.reason,
    })),
    tags: [{ name: "Astronomy", status: x.tags[0].status }],
  };
}
const C = createContext<any>(null);
export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState(initial),
    [loaded, setLoaded] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [status, setStatus] = useState("");
  const ref = useRef(data),
    lock = useRef(false);
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(ADMIN_KEY)
      .then((raw) => {
        if (raw && alive) {
          const d = validate(JSON.parse(raw));
          ref.current = d;
          setData(d);
        }
      })
      .catch(() => {
        if (alive)
          setError(
            "Saved admin preview could not load. Recreate your sample group.",
          );
      })
      .finally(() => {
        if (alive) setLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  async function save(patch: Partial<AdminData>) {
    if (lock.current || !loaded) return false;
    lock.current = true;
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const next = validate({ ...ref.current, ...patch });
      await AsyncStorage.setItem(ADMIN_KEY, JSON.stringify(next));
      ref.current = next;
      setData(next);
      setStatus("Saved on this device.");
      return true;
    } catch {
      setError("Could not save. Your draft is still here. Try again.");
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <C.Provider value={{ data, loaded, busy, error, status, save }}>
      {children}
    </C.Provider>
  );
}
export function useAdmin() {
  return useContext(C) as {
    data: AdminData;
    loaded: boolean;
    busy: boolean;
    error: string;
    status: string;
    save: (p: Partial<AdminData>) => Promise<boolean>;
  };
}
