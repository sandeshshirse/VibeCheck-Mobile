import { httpsCallable } from "firebase/functions";
import { requireFirebaseServices } from "./firebaseClient";

export interface ConnectionStudent {
  uid: string;
  username: string;
  displayName: string;
  bio: string;
  avatar: string;
}

export interface ConnectionSummary {
  otherUid: string;
  status: "pending" | "accepted";
  direction: "incoming" | "outgoing" | "accepted";
  createdAt: string | null;
  updatedAt: string | null;
  student: ConnectionStudent;
}

function emulatorFunctions() {
  const services = requireFirebaseServices();
  if (services.mode !== "emulator") {
    throw new Error("Connections are available only in the local demo.");
  }
  return services.functions;
}

async function call<TInput extends object, TResult>(name: string, data: TInput) {
  try {
    const result = await httpsCallable<TInput, TResult>(emulatorFunctions(), name, {
      timeout: 30000,
    })(data);
    return result.data;
  } catch (cause) {
    const code =
      cause && typeof cause === "object" && "code" in cause
        ? String(cause.code)
        : "";
    if (code === "functions/unauthenticated") {
      throw new Error("Your session expired. Sign in again.");
    }
    if (code === "functions/permission-denied") {
      throw new Error(
        "Both students must have approved membership and completed onboarding.",
      );
    }
    if (code === "functions/failed-precondition") {
      throw new Error(
        cause instanceof Error
          ? cause.message
          : "This relationship changed. Refresh and try again.",
      );
    }
    if (
      code === "functions/unavailable" ||
      code === "functions/deadline-exceeded" ||
      code === "functions/internal"
    ) {
      throw new Error(
        "Could not reach the local connections service. Check the emulator and Retry.",
      );
    }
    throw cause;
  }
}

export async function listConnections(collegeId: string) {
  const relationships: ConnectionSummary[] = [];
  let cursor: string | undefined;
  do {
    const page = await call<
      { collegeId: string; cursor?: string },
      { relationships: ConnectionSummary[]; nextCursor: string | null }
    >("listConnections", cursor ? { collegeId, cursor } : { collegeId });
    relationships.push(...page.relationships);
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  return relationships;
}

export function sendConnectionRequest(collegeId: string, targetUid: string) {
  return call<
    { collegeId: string; targetUid: string },
    { status: "pending" | "accepted"; duplicate: boolean; reciprocal: boolean }
  >("sendConnectionRequest", { collegeId, targetUid });
}

export function respondConnectionRequest(
  collegeId: string,
  senderUid: string,
  decision: "accept" | "decline",
) {
  return call<
    { collegeId: string; senderUid: string; decision: "accept" | "decline" },
    { status: "accepted" | "declined"; duplicate: boolean }
  >("respondConnectionRequest", { collegeId, senderUid, decision });
}

export function cancelConnectionRequest(collegeId: string, recipientUid: string) {
  return call<
    { collegeId: string; recipientUid: string },
    { status: "cancelled"; duplicate: boolean }
  >("cancelConnectionRequest", { collegeId, recipientUid });
}

export function removeConnection(collegeId: string, otherUid: string) {
  return call<
    { collegeId: string; otherUid: string },
    { status: "removed"; duplicate: boolean }
  >("removeConnection", { collegeId, otherUid });
}
