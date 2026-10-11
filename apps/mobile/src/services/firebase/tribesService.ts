import { httpsCallable } from "firebase/functions";
import { requireFirebaseServices } from "./firebaseClient";

export type TribeSummary = {
  id: string;
  name: string;
  description: string;
  category: "travel" | "movies" | "study" | "gossip" | "coding" | "sports";
  artwork: string;
  status: "active" | "archived";
  memberCount: number;
  isMember: boolean;
  isOwner: boolean;
  createdAt: string | null;
  updatedAt: string | null;
};

function functions() {
  const services = requireFirebaseServices();
  if (services.mode !== "emulator") {
    throw new Error("The trusted Tribe service is unavailable in this build. Preview data is not substituted.");
  }
  return services.functions;
}

function safeError(cause: unknown): Error {
  const code = cause && typeof cause === "object" && "code" in cause ? String(cause.code) : "";
  if (code === "functions/unauthenticated") return new Error("Your session expired. Sign in again.");
  if (code === "functions/permission-denied") return new Error("Approved student access with completed onboarding is required.");
  if (code === "functions/not-found") return new Error("This Tribe is unavailable. Refresh the list and try again.");
  if (code === "functions/failed-precondition" || code === "functions/invalid-argument" || code === "functions/already-exists") {
    return new Error(cause instanceof Error ? cause.message : "The Tribe request could not be completed.");
  }
  if (code === "functions/unavailable" || code === "functions/deadline-exceeded" || code === "functions/internal") {
    return new Error("Could not reach the local Tribe service. Check the emulator and Retry.");
  }
  return cause instanceof Error ? cause : new Error("The Tribe request could not be completed. Retry.");
}

async function call<TInput extends object, TResult>(name: string, data: TInput): Promise<TResult> {
  try {
    // Emulator Functions worker cold initialization can exceed 30s on Windows;
    // keep a firm bound while allowing the first local invocation to settle.
    const result = await httpsCallable<TInput, TResult>(functions(), name, { timeout: 90000 })(data);
    return result.data;
  } catch (cause) {
    throw safeError(cause);
  }
}

function isTribe(value: unknown): value is TribeSummary {
  if (!value || typeof value !== "object") return false;
  const row = value as Record<string, unknown>;
  return typeof row.id === "string" && /^t_[a-f0-9]{64}$/.test(row.id) &&
    typeof row.name === "string" && typeof row.description === "string" &&
    ["travel", "movies", "study", "gossip", "coding", "sports"].includes(String(row.category)) &&
    row.artwork === row.category && ["active", "archived"].includes(String(row.status)) &&
    Number.isInteger(row.memberCount) && Number(row.memberCount) >= 0 &&
    typeof row.isMember === "boolean" && typeof row.isOwner === "boolean" &&
    (row.createdAt === null || typeof row.createdAt === "string") &&
    (row.updatedAt === null || typeof row.updatedAt === "string");
}

type Page = { tribes: TribeSummary[]; nextCursor: string | null };
function isPage(value: unknown): value is Page {
  if (!value || typeof value !== "object") return false;
  const page = value as Record<string, unknown>;
  return Array.isArray(page.tribes) && page.tribes.every(isTribe) &&
    (page.nextCursor === null || (typeof page.nextCursor === "string" && /^t_[a-f0-9]{64}$/.test(page.nextCursor)));
}

async function allPages(name: "listTribes" | "listMyTribes", collegeId: string): Promise<TribeSummary[]> {
  const rows: TribeSummary[] = [];
  const seen = new Set<string>();
  let cursor: string | undefined;
  do {
    const page = await call<{ collegeId: string; cursor?: string }, Page>(name, cursor ? { collegeId, cursor } : { collegeId });
    if (!isPage(page)) throw new Error("The local Tribe service returned invalid data. Retry.");
    for (const row of page.tribes) if (!seen.has(row.id)) { seen.add(row.id); rows.push(row); }
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
  return rows;
}

export const listTribes = (collegeId: string) => allPages("listTribes", collegeId);
export const listMyTribes = (collegeId: string) => allPages("listMyTribes", collegeId);

export async function getTribe(collegeId: string, tribeId: string) {
  const result = await call<{ collegeId: string; tribeId: string }, { tribe: TribeSummary }>("getTribe", { collegeId, tribeId });
  if (!isTribe(result.tribe)) throw new Error("The local Tribe service returned invalid data. Retry.");
  return result.tribe;
}

export async function createTribe(input: { collegeId: string; name: string; description: string; category: TribeSummary["category"]; artwork: string; idempotencyKey: string }) {
  const result = await call<typeof input, { tribe: TribeSummary; duplicate: boolean }>("createTribe", input);
  if (!isTribe(result.tribe) || typeof result.duplicate !== "boolean") throw new Error("The local Tribe service returned invalid data. Retry.");
  return result;
}

export const joinTribe = (collegeId: string, tribeId: string) =>
  call<{ collegeId: string; tribeId: string }, { joined: true; duplicate: boolean; memberCount: number }>("joinTribe", { collegeId, tribeId });
export const leaveTribe = (collegeId: string, tribeId: string) =>
  call<{ collegeId: string; tribeId: string }, { left: true; duplicate: boolean; memberCount: number }>("leaveTribe", { collegeId, tribeId });
export const archiveTribe = (collegeId: string, tribeId: string) =>
  call<{ collegeId: string; tribeId: string }, { archived: true; duplicate: boolean }>("archiveTribe", { collegeId, tribeId });
