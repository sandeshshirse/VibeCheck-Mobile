import { httpsCallable } from "firebase/functions";
import { requireFirebaseServices } from "./firebaseClient";

export interface BlockedStudent {
  uid: string;
  student: {
    uid: string;
    username: string;
    displayName: string;
    bio: string;
    avatar: string;
  } | null;
  createdAt: string | null;
}

async function call<TInput extends object, TResult>(name: string, data: TInput) {
  const services = requireFirebaseServices();
  if (services.mode !== "emulator") {
    throw new Error("Student blocking is unavailable outside the local demo.");
  }
  try {
    return (await httpsCallable<TInput, TResult>(services.functions, name, {
      timeout: 30000,
    })(data)).data;
  } catch (cause) {
    const code = cause && typeof cause === "object" && "code" in cause ? String(cause.code) : "";
    if (code === "functions/unauthenticated") throw new Error("Your session expired. Sign in again.");
    if (code === "functions/permission-denied") throw new Error("Approved student access is required. Refresh your session and Retry.");
    if (code === "functions/not-found") throw new Error("This student is unavailable.");
    if (["functions/unavailable", "functions/deadline-exceeded", "functions/internal"].includes(code))
      throw new Error("Could not reach the local student safety service. Check the emulator and Retry.");
    throw cause;
  }
}

export function blockStudent(collegeId: string, targetUid: string) {
  return call<{ collegeId: string; targetUid: string }, { blocked: true; duplicate: boolean; removedRelationship: boolean }>(
    "blockStudent", { collegeId, targetUid },
  );
}

export async function listBlockedStudents(collegeId: string) {
  const blocked: BlockedStudent[] = [];
  const seen = new Set<string>();
  let cursor: string | undefined;
  do {
    const result = await call<{ collegeId: string; cursor?: string }, { blocked: BlockedStudent[]; nextCursor: string | null }>(
      "listBlockedStudents", cursor ? { collegeId, cursor } : { collegeId },
    );
    if (!Array.isArray(result.blocked) || result.blocked.some((item) =>
      !item || typeof item.uid !== "string" || (item.student !== null &&
        (item.student.uid !== item.uid || typeof item.student.username !== "string" ||
          typeof item.student.displayName !== "string" || typeof item.student.bio !== "string" ||
          typeof item.student.avatar !== "string"))))
      throw new Error("The blocked-student list could not be validated. Retry.");
    for (const item of result.blocked) if (!seen.has(item.uid)) { seen.add(item.uid); blocked.push(item); }
    cursor = result.nextCursor ?? undefined;
  } while (cursor);
  return { blocked };
}

export function unblockStudent(collegeId: string, targetUid: string) {
  return call<{ collegeId: string; targetUid: string }, { unblocked: true; duplicate: boolean }>(
    "unblockStudent", { collegeId, targetUid },
  );
}
