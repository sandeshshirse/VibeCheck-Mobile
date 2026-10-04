import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from "firebase/firestore";
import { requireFirebaseServices } from "./firebaseClient";
import type {
  CollegeMembership,
  PrivateUserRecord,
  PublicProfile,
} from "./schema";

export class ProfileValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ProfileValidationError";
  }
}

function cleanCollegeId(collegeId: string): string {
  const value = collegeId.trim();
  if (!value || value.includes("/"))
    throw new ProfileValidationError("Choose a valid college.");
  return value;
}

function validatePublicProfile(profile: PublicProfile): void {
  if (profile.username.trim().length < 2 || profile.username.length > 32) {
    throw new ProfileValidationError(
      "Username must contain 2 to 32 characters.",
    );
  }
  if (profile.bio.length > 280)
    throw new ProfileValidationError("Bio must be 280 characters or fewer.");
  if (
    profile.sharedTraits.length > 8 ||
    profile.sharedTraits.some((trait) => typeof trait !== "string")
  ) {
    throw new ProfileValidationError("Share no more than eight valid traits.");
  }
  if (profile.avatar !== null && profile.avatar.length > 2048) {
    throw new ProfileValidationError("Avatar reference is too long.");
  }
}

function validatePrivateRecord(
  record: Pick<PrivateUserRecord, "originalName" | "phone">,
): void {
  if (record.originalName.length > 120)
    throw new ProfileValidationError("Name is too long.");
  if (record.phone.length > 32)
    throw new ProfileValidationError("Phone number is too long.");
}

export async function readCollegeMembership(
  collegeId: string,
  uid: string,
): Promise<CollegeMembership | null> {
  const { firestore } = requireFirebaseServices();
  const snapshot = await getDoc(
    doc(firestore, "colleges", cleanCollegeId(collegeId), "members", uid),
  );
  if (!snapshot.exists()) return null;
  return { ...snapshot.data(), collegeId, uid } as CollegeMembership;
}

export function watchCollegeMembership(
  collegeId: string,
  uid: string,
  onMembership: (membership: CollegeMembership | null) => void,
  onError: (error: Error) => void = () => undefined,
): Unsubscribe {
  const { firestore } = requireFirebaseServices();
  // Firestore emits a cache-only, non-existent document before an offline
  // listener can reach the server. That is not a confirmed missing membership.
  let stop: Unsubscribe = () => undefined;
  let active = true;
  const fail = (error: Error) => {
    if (!active) return;
    active = false;
    clearTimeout(deadline);
    stop();
    onError(error);
  };
  const unavailable = () =>
    Object.assign(
      new Error(
        "Membership could not be confirmed by the server. Check your connection and Retry.",
      ),
      { code: "unavailable" },
    );
  const deadline = setTimeout(() => fail(unavailable()), 15000);
  stop = onSnapshot(
    doc(firestore, "colleges", cleanCollegeId(collegeId), "members", uid),
    { includeMetadataChanges: true },
    (snapshot) => {
      if (!active || snapshot.metadata.fromCache) return;
      clearTimeout(deadline);
      onMembership(
        snapshot.exists()
          ? ({ ...snapshot.data(), collegeId, uid } as CollegeMembership)
          : null,
      );
    },
    fail,
  );
  return () => {
    active = false;
    clearTimeout(deadline);
    stop();
  };
}

export function watchPublicProfile(
  collegeId: string,
  uid: string,
  onProfile: (profile: PublicProfile | null) => void,
  onError: (error: Error) => void = () => undefined,
): Unsubscribe {
  const { firestore } = requireFirebaseServices();
  return onSnapshot(
    doc(
      firestore,
      "colleges",
      cleanCollegeId(collegeId),
      "publicProfiles",
      uid,
    ),
    (snapshot) =>
      onProfile(snapshot.exists() ? (snapshot.data() as PublicProfile) : null),
    onError,
  );
}

/** Explicit owner action only. Preview/sample profiles are never migrated automatically. */
export async function saveMyPublicProfile(
  collegeId: string,
  uid: string,
  profile: PublicProfile,
): Promise<void> {
  validatePublicProfile(profile);
  const { firestore } = requireFirebaseServices();
  await setDoc(
    doc(
      firestore,
      "colleges",
      cleanCollegeId(collegeId),
      "publicProfiles",
      uid,
    ),
    {
      username: profile.username.trim(),
      avatar: profile.avatar,
      bio: profile.bio.trim(),
      sharedTraits: profile.sharedTraits,
      updatedAt: serverTimestamp(),
    },
    { merge: true },
  );
}

export async function readMyPrivateUserRecord(
  uid: string,
): Promise<PrivateUserRecord | null> {
  const { firestore } = requireFirebaseServices();
  const snapshot = await getDoc(doc(firestore, "privateUsers", uid));
  return snapshot.exists() ? (snapshot.data() as PrivateUserRecord) : null;
}

export async function createMyPrivateUserRecord(
  uid: string,
  record: Pick<PrivateUserRecord, "originalName" | "phone">,
): Promise<void> {
  validatePrivateRecord(record);
  const { firestore } = requireFirebaseServices();
  await setDoc(doc(firestore, "privateUsers", uid), {
    originalName: record.originalName.trim(),
    phone: record.phone.trim(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}

export async function updateMyPrivateUserRecord(
  uid: string,
  record: Pick<PrivateUserRecord, "originalName" | "phone">,
): Promise<void> {
  validatePrivateRecord(record);
  const { firestore } = requireFirebaseServices();
  await updateDoc(doc(firestore, "privateUsers", uid), {
    originalName: record.originalName.trim(),
    phone: record.phone.trim(),
    updatedAt: serverTimestamp(),
  });
}
