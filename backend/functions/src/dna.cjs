const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { Timestamp } = require("firebase-admin/firestore");
const { createHash } = require("node:crypto");
const {
  catalogue,
  catalogueVersion,
  validateResponse,
  validateHighlights,
  findQuestion,
  progress,
} = require("./catalogue-validator.cjs");

function input(request, keys) {
  if (!request.auth?.uid)
    throw new HttpsError("unauthenticated", "Sign in to use DNA.");
  const d = request.data;
  if (
    !d ||
    Array.isArray(d) ||
    typeof d !== "object" ||
    Object.keys(d).some((k) => !keys.includes(k)) ||
    typeof d.collegeId !== "string" ||
    !/^[a-z0-9-]{2,64}$/.test(d.collegeId)
  )
    throw new HttpsError(
      "invalid-argument",
      "Only documented DNA fields are accepted.",
    );
  return { uid: request.auth.uid, d };
}
async function student(tx, db, college, uid) {
  const m = await tx.get(db.doc(`colleges/${college}/members/${uid}`));
  if (
    !m.exists ||
    m.get("status") !== "approved" ||
    m.get("role") !== "student"
  )
    throw new HttpsError(
      "permission-denied",
      "Approved student membership is required.",
    );
}
module.exports = (db) => {
  async function mutate(request, kind) {
    const keys = [
      "collegeId",
      "version",
      "expectedRevision",
      "operationId",
      ...(kind === "answer"
        ? ["response"]
        : kind === "highlights"
          ? ["highlights"]
          : ["questionId", "audience"]),
    ];
    const { uid, d } = input(request, keys);
    if (
      d.version !== catalogueVersion ||
      !Number.isInteger(d.expectedRevision) ||
      d.expectedRevision < 0 ||
      typeof d.operationId !== "string" ||
      !/^[a-zA-Z0-9-]{8,80}$/.test(d.operationId)
    )
      throw new HttpsError(
        "invalid-argument",
        "Use the current catalogue and a valid revision.",
      );
    const error =
      kind === "answer"
        ? validateResponse(d.response)
        : kind === "highlights"
          ? validateHighlights(d.highlights)
          : !findQuestion(d.questionId) ||
              !["private", "college"].includes(d.audience)
            ? "Choose private or approved college students; connections are unavailable."
            : null;
    if (error) throw new HttpsError("invalid-argument", error);
    // Hash is for idempotency only; no raw answer logging or analytics.
    const digest = createHash("sha256").update(JSON.stringify(d)).digest("hex");
    const ref = db.doc(`colleges/${d.collegeId}/privateDNA/${uid}`);
    return db.runTransaction(async (tx) => {
      await student(tx, db, d.collegeId, uid);
      const snapshot = await tx.get(ref);
      const state = snapshot.exists
        ? snapshot.data()
        : {
            ownerUid: uid,
            collegeId: d.collegeId,
            version: catalogueVersion,
            revision: 0,
            responses: {},
            highlights: [],
            receipts: [],
          };
      if (
        state.version !== catalogueVersion ||
        state.ownerUid !== uid ||
        state.collegeId !== d.collegeId
      )
        throw new HttpsError(
          "failed-precondition",
          "Saved DNA uses an unsupported scope or version.",
        );
      const receipt = state.receipts.find((r) => r.id === d.operationId);
      if (receipt) {
        if (receipt.digest !== digest)
          throw new HttpsError(
            "invalid-argument",
            "Retry the same operation without changing its fields.",
          );
        return { saved: true, duplicate: true, revision: receipt.revision };
      }
      if (state.revision !== d.expectedRevision)
        throw new HttpsError(
          "aborted",
          "DNA changed in another session. Reload the latest answer before saving again.",
        );
      const revision = state.revision + 1,
        updatedAt = Timestamp.now();
      let questionId;
      if (kind === "answer") {
        questionId = d.response.questionId;
        state.responses[questionId] = {
          ...d.response,
          visibility: "private",
          revision,
          updatedAt,
        };
        // Editing always removes any older shared answer. Re-share explicitly.
      } else if (kind === "highlights") state.highlights = [...d.highlights];
      else {
        questionId = d.questionId;
        const answer = state.responses[questionId];
        if (
          !answer ||
          (d.audience !== "private" && answer.state !== "answered")
        )
          throw new HttpsError(
            "failed-precondition",
            "Save an answered prompt before sharing.",
          );
        state.responses[questionId] = {
          ...answer,
          visibility: d.audience,
          revision,
          updatedAt,
        };
      }
      if (questionId) {
        const shared = db.doc(
          `colleges/${d.collegeId}/sharedDNA/${uid}/answers/${questionId}`,
        );
        const answer = state.responses[questionId];
        if (answer.visibility === "college")
          tx.set(shared, {
            ownerUid: uid,
            collegeId: d.collegeId,
            audience: "college",
            response: {
              version: answer.version,
              questionId,
              state: answer.state,
              optionIds: answer.optionIds,
              text: answer.text,
              otherText: answer.otherText,
              specialChoice: answer.specialChoice,
            },
            revision,
            updatedAt,
          });
        else tx.delete(shared);
      }
      const categoryProgress = Object.fromEntries(
        catalogue.categories.map((c) => [c.id, progress(c, state.responses)]),
      );
      tx.set(ref, {
        ...state,
        categoryProgress,
        revision,
        updatedAt,
        receipts: [
          ...state.receipts,
          { id: d.operationId, digest, revision },
        ].slice(-32),
      });
      // Highlights are explicit stable tag IDs, separate from publicProfiles/answers.
      if (kind === "highlights")
        tx.set(db.doc(`colleges/${d.collegeId}/dnaHighlights/${uid}`), {
          ownerUid: uid,
          collegeId: d.collegeId,
          version: catalogueVersion,
          highlights: state.highlights,
          updatedAt,
        });
      return { saved: true, revision };
    });
  }
  return {
    saveDNAAnswer: onCall((request) => mutate(request, "answer")),
    saveDNAHighlights: onCall((request) => mutate(request, "highlights")),
    shareDNAAnswer: onCall((request) => mutate(request, "sharing")),
    readSharedDNA: onCall(async (request) => {
      const { uid, d } = input(request, ["collegeId", "ownerUid"]);
      if (
        typeof d.ownerUid !== "string" ||
        !/^[a-zA-Z0-9_-]{1,128}$/.test(d.ownerUid)
      )
        throw new HttpsError("invalid-argument", "Choose a valid owner.");
      return db.runTransaction(async (tx) => {
        await student(tx, db, d.collegeId, uid);
        await student(tx, db, d.collegeId, d.ownerUid);
        const projection = await tx.get(
          db.collection(
            `colleges/${d.collegeId}/sharedDNA/${d.ownerUid}/answers`,
          ),
        );
        return {
          answers: projection.docs
            .filter((x) => x.get("audience") === "college")
            .map((x) => ({
              response: x.get("response"),
              revision: x.get("revision"),
            })),
        };
      });
    }),
  };
};
