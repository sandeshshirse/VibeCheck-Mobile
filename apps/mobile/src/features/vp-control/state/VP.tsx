import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAdmin } from "../../admin-onboarding/state/Admin";
import AsyncStorage from "@react-native-async-storage/async-storage";
export const VP_KEY = "vibecheck.vp-control.v1";
export const OWNER = "creator";
export const vpPermissions = [
  "members",
  "verify",
  "announcements",
  "polls",
  "analytics",
  "groups",
  "branding",
  "dna",
  "reports",
] as const;
export type Permission = (typeof vpPermissions)[number];
export type Soul = {
  id: string;
  name: string;
  username: string;
  branch: string;
  year: string;
  variant: number;
  joinedDays: number;
};
export const souls: Soul[] = [
  {
    id: OWNER,
    name: "You (group creator)",
    username: "creator.vp",
    branch: "Community owner",
    year: "Creator",
    variant: 0,
    joinedDays: 60,
  },
  {
    id: "member-1",
    name: "Aarav Sharma",
    username: "aarav.vibes",
    branch: "Computer Engineering",
    year: "FY",
    variant: 2,
    joinedDays: 20,
  },
  {
    id: "member-2",
    name: "Ishita Singh",
    username: "ishita.writes",
    branch: "Information Technology",
    year: "FY",
    variant: 4,
    joinedDays: 12,
  },
  {
    id: "member-3",
    name: "Diya Mehta",
    username: "diya.art",
    branch: "E&TC",
    year: "SY",
    variant: 5,
    joinedDays: 4,
  },
  {
    id: "sample-1",
    name: "Aarohi Patil",
    username: "aarohi.designs",
    branch: "Computer Engineering",
    year: "FY",
    variant: 1,
    joinedDays: 0,
  },
  {
    id: "sample-2",
    name: "Kabir Shah",
    username: "kabir.codes",
    branch: "Information Technology",
    year: "SY",
    variant: 3,
    joinedDays: 0,
  },
];
export type VPAnnouncement = {
  id: string;
  title: string;
  body: string;
  audience: string;
  media: string;
  created: number;
};
export type VPPoll = {
  id: string;
  question: string;
  options: string[];
  multiple: boolean;
  audience: string;
  ends: number;
  closed: boolean;
  created: number;
};
export type DNACategory = {
  id: string;
  title: string;
  description: string;
  tags: string[];
  question: string;
  options: string[];
  published: boolean;
  archived: boolean;
};
export type VPData = {
  version: 1;
  vps: string[];
  actor: string;
  permissions: Record<Permission, boolean>;
  removed: string[];
  moderators: string[];
  announcements: VPAnnouncement[];
  polls: VPPoll[];
  dna: DNACategory[];
  audit: { id: string; action: string; actor: string; time: number }[];
  reportStatus: "open" | "reviewed" | "dismissed";
  notifications: boolean;
  displayName: string;
};
const initial: VPData = {
  version: 1,
  vps: [OWNER],
  actor: OWNER,
  permissions: Object.fromEntries(
    vpPermissions.map((p) => [p, true]),
  ) as Record<Permission, boolean>,
  removed: [],
  moderators: [],
  announcements: [],
  polls: [],
  dna: [],
  audit: [],
  reportStatus: "open",
  notifications: true,
  displayName: "Campus Creator",
};
function boundedText(x: any, n: number) {
  return typeof x === "string" && x.length <= n;
}
function valid(x: any): VPData {
  const moderators = x.moderators ?? [];
  if (
    !Array.isArray(moderators) ||
    moderators.some(
      (id: any) =>
        id === OWNER ||
        x.vps?.includes(id) ||
        x.removed?.includes(id) ||
        !souls.some((s) => s.id === id),
    )
  )
    throw Error("Invalid moderator roles");
  if (
    x?.version !== 1 ||
    !Array.isArray(x.vps) ||
    x.vps.length > 3 ||
    x.vps[0] !== OWNER ||
    new Set(x.vps).size !== x.vps.length ||
    x.vps.some((v: any) => !souls.some((s) => s.id === v)) ||
    !x.vps.includes(x.actor)
  )
    throw Error("Invalid VP seats");
  if (
    !x.permissions ||
    vpPermissions.some((k) => typeof x.permissions[k] !== "boolean") ||
    !Array.isArray(x.removed) ||
    x.removed.some(
      (id: any) =>
        id === OWNER || x.vps.includes(id) || !souls.some((s) => s.id === id),
    )
  )
    throw Error("Invalid VP permissions");
  if (
    !Array.isArray(x.announcements) ||
    x.announcements.length > 30 ||
    x.announcements.some(
      (a: any) =>
        !boundedText(a.id, 60) ||
        !boundedText(a.title, 80) ||
        !boundedText(a.body, 500) ||
        !boundedText(a.audience, 60) ||
        !boundedText(a.media, 1500000) ||
        (a.media && !/^data:image\/(png|jpeg|webp);base64,/.test(a.media)) ||
        !Number.isFinite(a.created),
    )
  )
    throw Error("Invalid announcements");
  if (
    !Array.isArray(x.polls) ||
    x.polls.length > 30 ||
    x.polls.some(
      (p: any) =>
        !boundedText(p.id, 60) ||
        !boundedText(p.question, 100) ||
        !boundedText(p.audience, 60) ||
        !Array.isArray(p.options) ||
        p.options.length < 2 ||
        p.options.length > 6 ||
        p.options.some((o: any) => !boundedText(o, 80)) ||
        typeof p.multiple !== "boolean" ||
        typeof p.closed !== "boolean" ||
        !Number.isFinite(p.ends) ||
        !Number.isFinite(p.created),
    )
  )
    throw Error("Invalid polls");
  if (
    !Array.isArray(x.dna) ||
    x.dna.length > 12 ||
    x.dna.some(
      (d: any) =>
        !/^custom-[a-z\d-]+$/.test(d.id) ||
        !boundedText(d.title, 40) ||
        !boundedText(d.description, 160) ||
        !boundedText(d.question, 120) ||
        !Array.isArray(d.tags) ||
        d.tags.length < 2 ||
        d.tags.length > 8 ||
        d.tags.some((t: any) => !boundedText(t, 24)) ||
        !Array.isArray(d.options) ||
        d.options.length !== 4 ||
        d.options.some((o: any) => !boundedText(o, 80)) ||
        typeof d.published !== "boolean" ||
        typeof d.archived !== "boolean",
    )
  )
    throw Error("Invalid DNA categories");
  if (
    !Array.isArray(x.audit) ||
    x.audit.length > 100 ||
    x.audit.some(
      (a: any) =>
        !boundedText(a.id, 60) ||
        !boundedText(a.action, 200) ||
        !souls.some((s) => s.id === a.actor) ||
        !Number.isFinite(a.time),
    ) ||
    !["open", "reviewed", "dismissed"].includes(x.reportStatus) ||
    typeof x.notifications !== "boolean" ||
    !boundedText(x.displayName, 40)
  )
    throw Error("Invalid VP activity");
  return {
    version: 1,
    vps: [...x.vps],
    actor: x.actor,
    permissions: Object.fromEntries(
      vpPermissions.map((k) => [k, x.permissions[k]]),
    ) as Record<Permission, boolean>,
    removed: [...x.removed],
    moderators: [...new Set(moderators)] as string[],
    announcements: x.announcements.map((a: any) => ({
      id: a.id,
      title: a.title,
      body: a.body,
      audience: a.audience,
      media: a.media,
      created: a.created,
    })),
    polls: x.polls.map((p: any) => ({
      id: p.id,
      question: p.question,
      options: [...p.options],
      multiple: p.multiple,
      audience: p.audience,
      ends: p.ends,
      closed: p.closed,
      created: p.created,
    })),
    dna: x.dna.map((d: any) => ({
      id: d.id,
      title: d.title,
      description: d.description,
      tags: [...d.tags],
      question: d.question,
      options: [...d.options],
      published: d.published,
      archived: d.archived,
    })),
    audit: x.audit.map((a: any) => ({
      id: a.id,
      action: a.action,
      actor: a.actor,
      time: a.time,
    })),
    reportStatus: x.reportStatus,
    notifications: x.notifications,
    displayName: x.displayName,
  };
}
const C = createContext<any>(null);
export function VPProvider({ children }: { children: React.ReactNode }) {
  const admin = useAdmin();
  const [data, setData] = useState(initial),
    [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [status, setStatus] = useState("");
  const ref = useRef(data),
    lock = useRef(false);
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(VP_KEY)
      .then((raw) => {
        if (raw && alive) {
          const d = valid(JSON.parse(raw));
          ref.current = d;
          setData(d);
        }
      })
      .catch(() => {
        if (alive)
          setError(
            "Saved VP controls could not load. The safe creator-only preview is shown.",
          );
      })
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  const can = (permission: Permission) =>
    ref.current.actor === OWNER || ref.current.permissions[permission];
  async function commit(
    patch: Partial<VPData>,
    action: string,
    permission?: Permission,
    ownerOnly = false,
  ) {
    if (lock.current || !ready) return false;
    const fieldPermissions: Partial<Record<keyof VPData, Permission>> = {
      removed: "members",
      moderators: "members",
      announcements: "announcements",
      polls: "polls",
      dna: "dna",
      reportStatus: "reports",
    };
    const deniedField = Object.keys(patch).some((key) => {
      const p = fieldPermissions[key as keyof VPData];
      return p && !can(p);
    });
    if (
      deniedField ||
      ((ownerOnly ||
        patch.vps !== undefined ||
        patch.permissions !== undefined ||
        patch.displayName !== undefined) &&
        ref.current.actor !== OWNER) ||
      (permission && !can(permission))
    ) {
      setError(
        "Your preview VP role cannot perform this action. Ask the creator.",
      );
      return false;
    }
    lock.current = true;
    setBusy(true);
    setError("");
    setStatus("");
    try {
      const now = Date.now();
      const next = valid({
        ...ref.current,
        ...patch,
        moderators: (patch.moderators ?? ref.current.moderators).filter(
          (id) => !(patch.removed ?? ref.current.removed).includes(id),
        ),
        audit: [
          { id: `event-${now}`, action, actor: ref.current.actor, time: now },
          ...ref.current.audit,
        ].slice(0, 100),
      });
      await AsyncStorage.setItem(VP_KEY, JSON.stringify(next));
      ref.current = next;
      setData(next);
      setStatus(action + " · saved locally");
      return true;
    } catch {
      setError(
        "Could not save VP controls. Your draft is still here. Try again.",
      );
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function seat(id: string, eligible: boolean) {
    const approved =
      id.startsWith("member-") ||
      admin.data.requests.some((r) => r.id === id && r.status === "approved");
    if (
      id === OWNER ||
      !eligible ||
      !approved ||
      admin.data.removed.includes(id) ||
      ref.current.removed.includes(id) ||
      !souls.some((s) => s.id === id)
    ) {
      setError("Only an approved, active sample member can hold a VP seat.");
      return false;
    }
    const existing = ref.current.vps.includes(id);
    if (!existing && ref.current.vps.length >= 3) {
      setError(
        "All 3 VP seats are occupied. Remove a delegated VP before adding another.",
      );
      return false;
    }
    return commit(
      {
        moderators: ref.current.moderators.filter((v) => v !== id),
        vps: existing
          ? ref.current.vps.filter((v) => v !== id)
          : [...ref.current.vps, id],
      },
      existing ? "Removed delegated VP" : "Appointed delegated VP",
      undefined,
      true,
    );
  }
  return (
    <C.Provider value={{ data, ready, busy, error, status, commit, seat, can }}>
      {children}
    </C.Provider>
  );
}
export function useVP() {
  return useContext(C) as {
    data: VPData;
    ready: boolean;
    busy: boolean;
    error: string;
    status: string;
    can: (p: Permission) => boolean;
    commit: (
      p: Partial<VPData>,
      action: string,
      permission?: Permission,
      ownerOnly?: boolean,
    ) => Promise<boolean>;
    seat: (id: string, eligible: boolean) => Promise<boolean>;
  };
}
export function localDate(time: number) {
  return new Date(time).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
