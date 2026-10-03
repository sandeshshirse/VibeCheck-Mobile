import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { colleges, College, vibeQuestions } from "../data/onboarding";
import { useFirebaseSession } from "../../../services/firebase/FirebaseSession";
export const ENTRY_KEY = "vibecheck.entry-preview.v1";
const stages = [
  "Profile",
  "EntryWelcome",
  "EntryIntro",
  "EntryIcebreakers",
  "EntryRole",
  "EntrySignIn",
  "EntryEmail",
  "EntryColleges",
  "EntryCreateGroup",
  "EntryGroup",
  "EntryID",
  "EntryConfirm",
  "EntryPending",
  "EntryRejected",
  "EntryApproved",
  "EntryHype",
  "EntryProfile",
  "EntryAvatar",
  "EntryProfilePreview",
  "EntryCreated",
  "EntryVibeIntro",
  "EntryVibeQuestion",
  "EntryVibeResult",
  "EntryHome",
  "EntryAdmin",
  "AdminWelcome",
  "AdminIdentity",
  "AdminID",
  "AdminConfirmID",
  "AdminCreateGroup",
  "AdminBranding",
  "AdminAccess",
  "AdminReady",
  "AdminDashboard",
] as const;
export type EntryStage = (typeof stages)[number];
export type EntryData = {
  version: 1;
  stage: EntryStage;
  role: "student" | "creator";
  collegeId: string;
  customCollege: College | null;
  verified: boolean;
  approval: "none" | "pending" | "approved" | "rejected";
  reason: string;
  answers: number[];
  username: string;
  publicName: string;
  publicBio: string;
  avatar: number;
  complete: boolean;
  reviewDecision: "pending" | "approved" | "rejected";
  reviewReason: string;
};
const initial: EntryData = {
  version: 1,
  stage: "EntryWelcome",
  role: "student",
  collegeId: "icem",
  customCollege: null,
  verified: false,
  approval: "none",
  reason: "",
  answers: [],
  username: "",
  publicName: "",
  publicBio: "",
  avatar: 0,
  complete: false,
  reviewDecision: "pending",
  reviewReason: "",
};
function restore(x: any): EntryData {
  if (
    x?.version !== 1 ||
    !stages.includes(x.stage) ||
    !["student", "creator"].includes(x.role)
  )
    throw Error("Invalid saved onboarding");
  const custom = x.customCollege;
  if (
    custom &&
    (!(typeof custom.id === "string" && /^[a-z0-9-]{2,64}$/.test(custom.id)) ||
      typeof custom.name !== "string" ||
      custom.name.length < 3 ||
      custom.name.length > 90 ||
      typeof custom.city !== "string" ||
      custom.city.length > 60 ||
      typeof custom.domain !== "string" ||
      custom.domain.length > 90)
  )
    throw Error("Invalid saved group");
  if (
    !(typeof x.collegeId === "string" && /^[a-z0-9-]{2,64}$/.test(x.collegeId)) ||
    !Array.isArray(x.answers) ||
    x.answers.length > 6 ||
    !x.answers.every(
      (a: any, i: number) =>
        Number.isInteger(a) && a >= 0 && a < vibeQuestions[i].options.length,
    ) ||
    !["none", "pending", "approved", "rejected"].includes(x.approval) ||
    typeof x.username !== "string" ||
    x.username.length > 24 ||
    !Number.isInteger(x.avatar) ||
    x.avatar < 0 ||
    x.avatar > 8 ||
    typeof x.verified !== "boolean" ||
    typeof x.complete !== "boolean"
  )
    throw Error("Invalid saved progress");
  return {
    ...initial,
    stage: x.stage,
    role: x.role,
    collegeId: x.collegeId,
    verified: x.verified,
    approval: x.approval,
    answers: x.answers,
    username: x.username,
    publicName:
      typeof x.publicName === "string" ? x.publicName.slice(0, 40) : "",
    publicBio: typeof x.publicBio === "string" ? x.publicBio.slice(0, 140) : "",
    avatar: x.avatar,
    complete: x.complete,
    reviewDecision: ["pending", "approved", "rejected"].includes(
      x.reviewDecision,
    )
      ? x.reviewDecision
      : "pending",
    reviewReason:
      typeof x.reviewReason === "string" ? x.reviewReason.slice(0, 200) : "",
    reason: typeof x.reason === "string" ? x.reason.slice(0, 200) : "",
    customCollege: custom
      ? {
          id: custom.id,
          name: custom.name,
          city: custom.city,
          domain: custom.domain,
          label: "YOUR CAMPUS",
          members: 1,
          description: "Your locally created college community.",
          creator: custom.creator === true,
        }
      : null,
  };
}
type Draft = {
  realName: string;
  phone: string;
  roll: string;
  branch: string;
  email: string;
  photo: string;
  publicName: string;
  bio: string;
  publicPhoto: string;
};
const emptyDraft: Draft = {
  realName: "",
  phone: "",
  roll: "",
  branch: "",
  email: "",
  photo: "",
  publicName: "",
  bio: "",
  publicPhoto: "",
};
const C = createContext<any>(null);
export function OnboardingProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = useFirebaseSession();
  const storageKey = auth.mode === "preview" ? ENTRY_KEY : `${ENTRY_KEY}:${auth.session?.uid ?? "signed-out"}`;
  const [data, setData] = useState<EntryData>(initial),
    [ready, setReady] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [draft, setDraft] = useState<Draft>(emptyDraft);
  const ref = useRef(data),
    lock = useRef(false);
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(storageKey)
      .then((raw) => {
        if (!alive || !raw) return;
        const d = restore(JSON.parse(raw));
        ref.current = d;
        setData(d);
        setDraft((x) => ({ ...x, publicName: d.publicName, bio: d.publicBio }));
      })
      .catch(() => {
        if (alive)
          setError(
            "Saved onboarding could not be restored. Start again with sample details.",
          );
      })
      .finally(() => {
        if (alive) setReady(true);
      });
    return () => {
      alive = false;
    };
  }, [storageKey]);
  async function save(patch: Partial<EntryData>) {
    if (lock.current || !ready) return false;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const d = restore({ ...ref.current, ...patch });
      await AsyncStorage.setItem(storageKey, JSON.stringify(d));
      ref.current = d;
      setData(d);
      return true;
    } catch {
      setError(
        "Could not save this step. Your choices are still here. Try again.",
      );
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  const college =
    data.customCollege && data.collegeId === data.customCollege.id
      ? data.customCollege
      : colleges.find((c) => c.id === data.collegeId) || colleges[0];
  return (
    <C.Provider
      value={{
        data,
        ready,
        busy,
        error,
        save,
        college,
        draft,
        setDraft,
        clearPrivate: () => setDraft(emptyDraft),
      }}
    >
      {children}
    </C.Provider>
  );
}
export function useOnboarding() {
  return useContext(C) as {
    data: EntryData;
    ready: boolean;
    busy: boolean;
    error: string;
    save: (p: Partial<EntryData>) => Promise<boolean>;
    college: College;
    draft: Draft;
    setDraft: React.Dispatch<React.SetStateAction<Draft>>;
    clearPrivate: () => void;
  };
}
