const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { readPairBlocks } = require('./blocking.cjs');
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
    m.get("role") !== "student" ||
    m.get("collegeId") !== college ||
    m.get("uid") !== uid
  )
    throw new HttpsError(
      "permission-denied",
      "Approved student membership is required.",
    );
}
async function completeStudent(tx, db, college, uid) {
  await student(tx, db, college, uid);
  const setup = await tx.get(
    db.doc(`colleges/${college}/studentOnboarding/${uid}`),
  );
  if (
    !setup.exists ||
    setup.get("profileComplete") !== true ||
    setup.get("introComplete") !== true
  )
    throw new HttpsError(
      "permission-denied",
      "Completed student onboarding is required to read shared DNA.",
    );
}
function connectionPairId(college, uidA, uidB) {
  const pair = [uidA, uidB].sort();
  return createHash("sha256")
    .update(`${college}\0${pair[0]}\0${pair[1]}`)
    .digest("hex");
}
function sharedAnswer(response) {
  const question = findQuestion(response?.questionId);
  if (!question || response.state !== "answered" || validateResponse(response))
    return null;
  const category = catalogue.categories.find((item) =>
    item.questions.some((candidate) => candidate.id === question.id),
  );
  const options = question.option_pool
    ? catalogue.option_pools[question.option_pool]?.entries || []
    : question.options || [];
  const answerLines = response.optionIds
    .map((id) => options.find((option) => option.id === id)?.label)
    .filter(Boolean);
  if (response.text) answerLines.push(response.text);
  if (response.specialChoice === "other" && response.otherText)
    answerLines.push(`Other: ${response.otherText}`);
  else if (response.specialChoice && response.specialChoice !== "other")
    answerLines.push(
      response.specialChoice === "prefer_not_to_say"
        ? "Prefer not to say"
        : "None",
    );
  if (!answerLines.length) return null;
  return {
    questionId: question.id,
    categoryTitle: category?.title || "Vibe",
    prompt: question.prompt,
    answerLines,
  };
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
              !["private", "college", "connections"].includes(d.audience)
            ? "Choose private, college, or accepted connections."
            : null;
    if (error) throw new HttpsError("invalid-argument", error);
    // Hash is for idempotency only; no raw answer logging or analytics.
    const digest = createHash("sha256").update(JSON.stringify(d)).digest("hex");
    const ref = db.doc(`colleges/${d.collegeId}/privateDNA/${uid}`);
    return db.runTransaction(async (tx) => {
      const connectionAudience = kind === "sharing" && d.audience === "connections";
      if (connectionAudience) await completeStudent(tx, db, d.collegeId, uid);
      else await student(tx, db, d.collegeId, uid);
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
      const connectionGrants = {};
      const acceptedConnections = [];
      if (connectionAudience) {
        const relationships = await tx.get(
          db.collection(`colleges/${d.collegeId}/connections`)
            .where("participantUids", "array-contains", uid)
            .limit(101),
        );
        if (relationships.size > 100)
          throw new HttpsError(
            "resource-exhausted",
            "Too many accepted connections to share this answer safely. Choose the college audience or make it private.",
          );
        for (const relation of relationships.docs) {
          const participants = relation.get("participantUids");
          if (!Array.isArray(participants) || participants.length !== 2 ||
              participants.some((participant) => typeof participant !== "string") ||
              !participants.includes(uid) || participants[0] === participants[1] ||
              relation.id !== connectionPairId(d.collegeId, participants[0], participants[1]))
            continue;
          const otherUid = participants.find((participant) => participant !== uid);
          if (
            !otherUid ||
            relation.get("status") !== "accepted" ||
            !relation.get("acceptedAt")
          )
            continue;
          const blocks = await readPairBlocks(tx, db, d.collegeId, uid, otherUid);
          if (blocks.blocked) continue;
          const [member, setup] = await Promise.all([
            tx.get(db.doc(`colleges/${d.collegeId}/members/${otherUid}`)),
            tx.get(db.doc(`colleges/${d.collegeId}/studentOnboarding/${otherUid}`)),
          ]);
          if (!member.exists || member.get("status") !== "approved" || member.get("role") !== "student" ||
              !setup.exists || setup.get("profileComplete") !== true || setup.get("introComplete") !== true)
            continue;
          connectionGrants[relation.id] = { acceptedAt: relation.get("acceptedAt") };
          acceptedConnections.push(relation);
        }
        if (!acceptedConnections.length)
          throw new HttpsError(
            "failed-precondition",
            "Connect with an eligible student before sharing to accepted connections.",
          );
      }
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
        if (answer.visibility === "college" || answer.visibility === "connections")
          tx.set(shared, {
            ownerUid: uid,
            collegeId: d.collegeId,
            audience: answer.visibility,
            response: {
              version: answer.version,
              questionId,
              state: answer.state,
              optionIds: answer.optionIds,
              text: answer.text,
              otherText: answer.otherText,
              specialChoice: answer.specialChoice,
            },
            ...(answer.visibility === "connections" ? { connectionGrants } : {}),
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
      const { uid, d } = input(request, ["collegeId", "ownerUid", "audience"]);
      if (
        typeof d.ownerUid !== "string" ||
        !/^[a-zA-Z0-9_-]{1,128}$/.test(d.ownerUid)
      )
        throw new HttpsError("invalid-argument", "Choose a valid owner.");
      return db.runTransaction(async (tx) => {
        const audience = d.audience === undefined ? "college" : d.audience;
        if (!["college", "connections"].includes(audience))
          throw new HttpsError("invalid-argument", "Choose a supported sharing audience.");
        await completeStudent(tx, db, d.collegeId, uid);
        await completeStudent(tx, db, d.collegeId, d.ownerUid);
        const blocks = await readPairBlocks(tx, db, d.collegeId, uid, d.ownerUid);
        if (blocks.blocked)
          throw new HttpsError('not-found', 'This shared content is unavailable.');
        let pairId = null;
        let acceptedAt = null;
        if (audience === "connections") {
          pairId = connectionPairId(d.collegeId, uid, d.ownerUid);
          const relation = await tx.get(
            db.doc(`colleges/${d.collegeId}/connections/${pairId}`),
          );
          const participants = relation.get("participantUids");
          acceptedAt = relation.get("acceptedAt");
          if (!relation.exists || relation.get("status") !== "accepted" ||
              !Array.isArray(participants) || participants.length !== 2 ||
              !participants.includes(uid) || !participants.includes(d.ownerUid) ||
              participants[0] === participants[1] || !acceptedAt)
            throw new HttpsError(
              "permission-denied",
              "Only an accepted, current connection can read this answer.",
            );
        }
        const projection = await tx.get(
          db.collection(
            `colleges/${d.collegeId}/sharedDNA/${d.ownerUid}/answers`,
          ),
        );
        return {
          answers: projection.docs
            .filter((x) => {
              if (x.get("ownerUid") !== d.ownerUid || x.get("collegeId") !== d.collegeId ||
                  x.get("audience") !== audience) return false;
              if (audience === "college") return true;
              const grant = x.get("connectionGrants")?.[pairId];
              const response = x.get("response");
              return !!grant?.acceptedAt?.isEqual?.(acceptedAt) &&
                response?.questionId === x.id;
            })
            .map((x) => audience === "college"
              ? { response: x.get("response"), revision: x.get("revision") }
              : sharedAnswer(x.get("response")))
            .filter(Boolean),
        };
      });
    }),
  };
};
