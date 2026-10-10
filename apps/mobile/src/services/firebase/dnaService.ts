import { doc, onSnapshot } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { requireFirebaseServices } from "./firebaseClient";
import {
  catalogueVersion,
  Response,
  validateResponse,
  validateHighlights,
} from "../../features/dna/data/catalogue";

export type StoredResponse = Response & {
  visibility: "private" | "college" | "connections";
  revision: number;
};
export type DNARecord = {
  ownerUid: string;
  collegeId: string;
  version: string;
  revision: number;
  responses: Record<string, StoredResponse>;
  highlights: string[];
};
export function watchDNA(
  collegeId: string,
  uid: string,
  value: (r: DNARecord | null) => void,
  fail: (e: Error) => void,
) {
  const services = requireFirebaseServices();
  if (services.mode !== "emulator")
    throw new Error(
      "Cloud DNA saving and sharing are unavailable. No preview answers will be used.",
    );
  return onSnapshot(
    doc(services.firestore, "colleges", collegeId, "privateDNA", uid),
    { includeMetadataChanges: true },
    (snapshot) => {
      if (snapshot.metadata.fromCache) {
        fail(
          new Error(
            "Cannot confirm saved DNA while offline. Reconnect and Retry.",
          ),
        );
        return;
      }
      try {
        if (!snapshot.exists()) {
          value(null);
          return;
        }
        const r = snapshot.data() as DNARecord;
        if (
          r.ownerUid !== uid ||
          r.collegeId !== collegeId ||
          r.version !== catalogueVersion ||
          !Number.isInteger(r.revision) ||
          r.revision < 0 ||
          validateHighlights(r.highlights) ||
          !r.responses ||
          typeof r.responses !== "object" ||
          Array.isArray(r.responses)
        )
          throw new Error("Saved DNA scope or version is invalid. Retry.");
        for (const [id, answer] of Object.entries(r.responses)) {
          const { visibility, revision, updatedAt, ...response } =
            answer as StoredResponse & { updatedAt?: unknown };
          if (
            id !== answer.questionId ||
            validateResponse(response) ||
            !["private", "college", "connections"].includes(visibility) ||
            !Number.isInteger(revision)
          )
            throw new Error("Saved DNA answer could not be validated. Retry.");
        }
        value(r);
      } catch (e) {
        fail(e instanceof Error ? e : new Error("DNA loading failed. Retry."));
      }
    },
    (e) =>
      fail(
        new Error(
          e.code === "permission-denied"
            ? "DNA access denied. Confirm your approved membership or sign out."
            : "DNA could not load. Check the emulator connection and Retry.",
        ),
      ),
  );
}
export async function dnaMutation(
  name: "saveDNAAnswer" | "saveDNAHighlights" | "shareDNAAnswer",
  data: Record<string, unknown>,
) {
  const services = requireFirebaseServices();
  if (services.mode !== "emulator")
    throw new Error(
      "Cloud DNA services are unavailable; preview saving is not substituted.",
    );
  try {
    const result = await httpsCallable<
      Record<string, unknown>,
      { saved: true; revision: number }
    >(services.functions, name, { timeout: 60000 })(data);
    if (result.data.saved !== true || !Number.isInteger(result.data.revision))
      throw new Error("Save acknowledgement was invalid. Retry.");
    return result.data;
  } catch (e) {
    const code = (e as { code?: string })?.code;
    if (code === "functions/aborted")
      throw new Error(
        "DNA changed in another session. Reload latest before retrying.",
      );
    if (code === "functions/permission-denied")
      throw new Error(
        "DNA access denied. Approved student membership is required.",
      );
    if (
      [
        "functions/internal",
        "functions/unavailable",
        "functions/deadline-exceeded",
      ].includes(code || "")
    )
      throw new Error(
        "DNA save was not confirmed. Check the emulator connection and Retry.",
      );
    throw e;
  }
}

export type SharedConnectionAnswer = {
  questionId: string;
  categoryTitle: string;
  prompt: string;
  answerLines: string[];
};

export async function readConnectionSharedDNA(
  collegeId: string,
  ownerUid: string,
): Promise<SharedConnectionAnswer[]> {
  const services = requireFirebaseServices();
  if (services.mode !== "emulator")
    throw new Error(
      "Connection-shared DNA is unavailable outside the local demo.",
    );
  try {
    const result = await httpsCallable<
      { collegeId: string; ownerUid: string; audience: "connections" },
      { answers: SharedConnectionAnswer[] }
    >(services.functions, "readSharedDNA", { timeout: 30000 })({
      collegeId,
      ownerUid,
      audience: "connections",
    });
    if (
      !result.data ||
      !Array.isArray(result.data.answers) ||
      result.data.answers.some(
        (answer) =>
          typeof answer.questionId !== "string" ||
          typeof answer.categoryTitle !== "string" ||
          typeof answer.prompt !== "string" ||
          !Array.isArray(answer.answerLines) ||
          answer.answerLines.some((line) => typeof line !== "string"),
      )
    )
      throw new Error("The shared answer response could not be validated.");
    return result.data.answers;
  } catch (cause) {
    const code = (cause as { code?: string })?.code;
    if (code === "functions/permission-denied")
      throw new Error(
        "These answers are unavailable. A current accepted connection and completed student access are required.",
      );
    if (code === "functions/unauthenticated")
      throw new Error("Sign in again to view shared answers.");
    if (
      [
        "functions/unavailable",
        "functions/deadline-exceeded",
        "functions/internal",
      ].includes(code || "")
    )
      throw new Error(
        "Shared answers could not load from the local emulator. Check the connection and Retry.",
      );
    throw cause;
  }
}
