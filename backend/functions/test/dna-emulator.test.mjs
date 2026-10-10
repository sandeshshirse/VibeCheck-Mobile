import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { createHash } from "node:crypto";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const mobileRequire = createRequire(
  new URL("../../../apps/mobile/package.json", import.meta.url),
);
const { initializeTestEnvironment, assertFails, assertSucceeds } =
  mobileRequire("@firebase/rules-unit-testing");
const { doc, getDocFromServer, getDocs, collection, setDoc } =
  mobileRequire("firebase/firestore");
const { initializeApp, deleteApp } = require("firebase-admin/app");
const { getFirestore } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");
const {
  catalogue,
  catalogueVersion,
  emptyResponse,
} = require("../src/catalogue-validator.cjs");
const project = "demo-vibecheck-local",
  college = "dna-tests";
assert.equal(process.env.GCLOUD_PROJECT, project);
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8080");
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, "127.0.0.1:9099");
const app = initializeApp({ projectId: project }, "dna-tests"),
  db = getFirestore(app),
  auth = getAuth(app);
let env,
  owner,
  other,
  vp,
  outsider,
  pending,
  sequence = 0;
const createdUsers = [];
const createdRelationships = new Set();
async function user(c = college, role = "student", status = "approved") {
  const u = await auth.createUser({
    email: `dna-${Date.now()}-${sequence++}@demo.vibecheck.test`,
    password: "SyntheticDNA-2026!",
  });
  await db
    .doc(`colleges/${c}/members/${u.uid}`)
    .set({ collegeId: c, uid: u.uid, role, status });
  createdUsers.push({ uid: u.uid, collegeId: c });
  if (status === "approved" && role === "student") {
    await db.doc(`colleges/${c}/studentOnboarding/${u.uid}`).set({
      profileComplete: true,
      introComplete: true,
    });
  }
  const response = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key",
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: u.email,
        password: "SyntheticDNA-2026!",
        returnSecureToken: true,
      }),
    },
  );
  return { uid: u.uid, token: (await response.json()).idToken, email: u.email };
}
async function call(name, actor, data) {
  const r = await fetch(
    `http://127.0.0.1:5001/${project}/us-central1/${name}`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(actor ? { authorization: `Bearer ${actor.token}` } : {}),
      },
      body: JSON.stringify({ data }),
      signal: AbortSignal.timeout(90000),
    },
  );
  const body = await r.json();
  if (body.error) {
    const e = new Error(body.error.message);
    e.code = body.error.status;
    throw e;
  }
  assert.ok(r.ok);
  return body.result;
}
const input = (revision = 0) => ({
  collegeId: college,
  version: catalogueVersion,
  expectedRevision: revision,
  operationId: `test-dna-operation-${Date.now()}-${sequence++}`,
});
const answer = (id, optionIds = []) => ({ ...emptyResponse(id), optionIds });
const privateRef = () => db.doc(`colleges/${college}/privateDNA/${owner.uid}`);
const deny = (promise, code = "PERMISSION_DENIED") =>
  assert.rejects(promise, (e) => e.code === code);
before(async () => {
  assert.equal(
    readFileSync(new URL("../src/catalogue.v1.json", import.meta.url), "utf8"),
    readFileSync(
      new URL(
        "../../../docs/content/dna-catalogue-v1/VibeCheck_DNA_Catalogue_v1.json",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  env = await initializeTestEnvironment({
    projectId: project,
    firestore: {
      host: "127.0.0.1",
      port: 8080,
      rules: readFileSync(
        new URL("../../firebase/firestore.rules", import.meta.url),
        "utf8",
      ),
    },
  });
  owner = await user();
  other = await user();
  vp = await user(college, "vp");
  outsider = await user("dna-other-campus");
  pending = await user(college, "student", "pending");
});
after(async () => {
  await env?.cleanup();
  await Promise.all([...createdRelationships].map((path) => db.doc(path).delete().catch(() => undefined)));
  await Promise.all(createdUsers.flatMap(({ uid, collegeId: c }) => [
    db.doc(`colleges/${c}/members/${uid}`).delete().catch(() => undefined),
    db.doc(`colleges/${c}/studentOnboarding/${uid}`).delete().catch(() => undefined),
    db.doc(`colleges/${c}/privateDNA/${uid}`).delete().catch(() => undefined),
    db.doc(`colleges/${c}/dnaHighlights/${uid}`).delete().catch(() => undefined),
    db.doc(`colleges/${c}/publicProfiles/${uid}`).delete().catch(() => undefined),
    db.recursiveDelete(db.doc(`colleges/${c}/sharedDNA/${uid}`)).catch(() => undefined),
    auth.deleteUser(uid).catch(() => undefined),
  ]));
  await deleteApp(app);
});

test("trusted validation: authentication, role/college ownership, all skips, known IDs, limits and version", async () => {
  const q = catalogue.categories.find((c) => c.id === "future").questions[0];
  const valid = {
    ...input(),
    response: answer(
      q.id,
      q.options.slice(0, 7).map((o) => o.id),
    ),
  };
  await deny(call("saveDNAAnswer", null, valid), "UNAUTHENTICATED");
  for (const actor of [vp, outsider, pending])
    await deny(call("saveDNAAnswer", actor, valid));
  const invalid = [
    {
      response: answer(q.id, [
        ...q.options.slice(0, 6).map((o) => o.id),
        "unknown-option",
      ]),
    },
    { response: { ...emptyResponse("style.q08"), text: 123 } },
    {
      response: {
        ...emptyResponse("tech.q02"),
        optionIds: [catalogue.option_pools.tech_creators.entries[0].id],
        specialChoice: "none",
      },
    },
    {
      response: {
        ...emptyResponse("tech.q02"),
        specialChoice: "other",
        otherText: "",
      },
    },
    { ownerUid: other.uid },
    { version: "bad" },
    { response: answer("unknown") },
    {
      response: answer(
        q.id,
        q.options.slice(0, 6).map((o) => o.id),
      ),
    },
    {
      response: answer(
        q.id,
        q.options.slice(0, 8).map((o) => o.id),
      ),
    },
    { response: answer(q.id, Array(7).fill(q.options[0].id)) },
    { response: { ...emptyResponse("style.q08"), text: "x".repeat(401) } },
  ];
  for (const fields of invalid)
    await deny(
      call("saveDNAAnswer", owner, { ...valid, ...fields }),
      "INVALID_ARGUMENT",
    );
  await call("saveDNAAnswer", owner, valid);
  let revision = 1;
  // Exercise all 290 optional skips through actual trusted callables.
  for (const c of catalogue.categories)
    for (const prompt of c.questions) {
      await call("saveDNAAnswer", owner, {
        ...input(revision++),
        response: { ...emptyResponse(prompt.id), state: "skipped" },
      });
    }
  const multi = catalogue.categories
    .flatMap((c) => c.questions)
    .find((q) => q.type === "multi" && q.id !== "future.q01" && q.options);
  await call("saveDNAAnswer", owner, {
    ...input(revision),
    response: answer(multi.id, [multi.options[0].id]),
  });
  const state = (await privateRef().get()).data();
  assert.equal(Object.keys(state.responses).length, 290);
  assert.equal(state.categoryProgress.future.answered, 0);
  assert.equal(state.categoryProgress.future.skipped, 10);
});

test("owner persistence/highlights and client rules deny private access to other students/VPs and direct writes", async () => {
  const revision = (await privateRef().get()).get("revision");
  const tags = catalogue.categories[0].suggested_interest_tags
    .slice(0, 4)
    .map((t) => t.id);
  await deny(
    call("saveDNAHighlights", owner, {
      ...input(revision),
      highlights: [
        ...tags,
        catalogue.categories[0].suggested_interest_tags[4].id,
      ],
    }),
    "INVALID_ARGUMENT",
  );
  await call("saveDNAHighlights", owner, {
    ...input(revision),
    highlights: [],
  });
  await call("saveDNAHighlights", owner, {
    ...input(revision + 1),
    highlights: tags,
  });
  const ownerDB = env.authenticatedContext(owner.uid).firestore();
  const path = `colleges/${college}/privateDNA/${owner.uid}`;
  assert.deepEqual(
    (await assertSucceeds(getDocFromServer(doc(ownerDB, path)))).data()
      .highlights,
    tags,
  );
  // New authenticated context represents a fresh client; canonical state is server-side.
  assert.deepEqual(
    (
      await getDocFromServer(
        doc(env.authenticatedContext(owner.uid).firestore(), path),
      )
    ).data().highlights,
    tags,
  );
  for (const actor of [other, vp, outsider])
    await assertFails(
      getDocFromServer(
        doc(env.authenticatedContext(actor.uid).firestore(), path),
      ),
    );
  await assertFails(
    getDocFromServer(doc(env.unauthenticatedContext().firestore(), path)),
  );
  await assertFails(
    getDocs(collection(ownerDB, `colleges/${college}/privateDNA`)),
  );
  await assertFails(setDoc(doc(ownerDB, path), { highlights: [] }));
  assert.equal(
    (await db.doc(`colleges/${college}/publicProfiles/${owner.uid}`).get())
      .exists,
    false,
  );
  const projected = (
    await db.doc(`colleges/${college}/dnaHighlights/${owner.uid}`).get()
  ).data();
  assert.deepEqual(Object.keys(projected).sort(), [
    "collegeId",
    "highlights",
    "ownerUid",
    "updatedAt",
    "version",
  ]);
});

test("atomic concurrent edits and lost acknowledgements: one stale writer denied, exact retry idempotent", async () => {
  const revision = (await privateRef().get()).get("revision");
  const a = {
    ...input(revision),
    response: {
      ...emptyResponse("style.q08"),
      text: "Synthetic private style A",
    },
  };
  const b = {
    ...input(revision),
    response: {
      ...emptyResponse("style.q08"),
      text: "Synthetic private style B",
    },
  };
  const results = await Promise.allSettled([
    call("saveDNAAnswer", owner, a),
    call("saveDNAAnswer", owner, b),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(
    results.find((r) => r.status === "rejected").reason.code,
    "ABORTED",
  );
  const winner = results[0].status === "fulfilled" ? a : b;
  // Deliberately discard original acknowledgement and retry the identical request.
  assert.equal((await call("saveDNAAnswer", owner, winner)).duplicate, true);
  assert.equal((await privateRef().get()).get("revision"), revision + 1);
  await deny(
    call("saveDNAAnswer", owner, {
      ...winner,
      response: {
        ...winner.response,
        text: "Changed payload using old operation",
      },
    }),
    "INVALID_ARGUMENT",
  );
});

test("explicit college sharing, private reset, revocation and owner membership revocation enforced", async () => {
  let revision = (await privateRef().get()).get("revision");
  const share = (audience) => ({
    ...input(revision),
    questionId: "style.q08",
    audience,
  });
  await deny(
    call("shareDNAAnswer", owner, share("connections")),
    "FAILED_PRECONDITION",
  );
  assert.deepEqual(
    (
      await call("readSharedDNA", other, {
        collegeId: college,
        ownerUid: owner.uid,
      })
    ).answers,
    [],
  );
  await call("shareDNAAnswer", owner, share("college"));
  revision++;
  const projectedPath = `colleges/${college}/sharedDNA/${owner.uid}/answers/style.q08`;
  const viewerDB = env.authenticatedContext(other.uid).firestore();
  await assertSucceeds(getDocFromServer(doc(viewerDB, projectedPath)));
  const shared = await call("readSharedDNA", other, {
    collegeId: college,
    ownerUid: owner.uid,
  });
  assert.equal(shared.answers.length, 1);
  assert.equal(shared.answers[0].response.questionId, "style.q08");
  for (const actor of [vp, outsider, pending, null]) {
    await deny(
      call("readSharedDNA", actor, { collegeId: college, ownerUid: owner.uid }),
      actor ? "PERMISSION_DENIED" : "UNAUTHENTICATED",
    );
    await assertFails(
      getDocFromServer(
        doc(
          actor
            ? env.authenticatedContext(actor.uid).firestore()
            : env.unauthenticatedContext().firestore(),
          projectedPath,
        ),
      ),
    );
  }
  await call("shareDNAAnswer", owner, share("private"));
  revision++;
  await assertFails(getDocFromServer(doc(viewerDB, projectedPath)));
  assert.deepEqual(
    (
      await call("readSharedDNA", other, {
        collegeId: college,
        ownerUid: owner.uid,
      })
    ).answers,
    [],
  );
  await call("shareDNAAnswer", owner, share("college"));
  revision++;
  await call("saveDNAAnswer", owner, {
    ...input(revision),
    response: {
      ...emptyResponse("style.q08"),
      text: "Synthetic edited answer resets sharing",
    },
  });
  revision++;
  await assertFails(getDocFromServer(doc(viewerDB, projectedPath)));
  await call("shareDNAAnswer", owner, share("college"));
  await db
    .doc(`colleges/${college}/members/${owner.uid}`)
    .update({ status: "rejected" });
  await assertFails(getDocFromServer(doc(viewerDB, projectedPath)));
  await assertFails(
    getDocFromServer(
      doc(
        env.authenticatedContext(owner.uid).firestore(),
        `colleges/${college}/privateDNA/${owner.uid}`,
      ),
    ),
  );
  await deny(
    call("readSharedDNA", other, { collegeId: college, ownerUid: owner.uid }),
  );
  await deny(
    call("saveDNAAnswer", owner, {
      ...input(revision + 1),
      response: { ...emptyResponse("future.q01"), state: "skipped" },
    }),
  );
});

test("connections DNA requires current accepted pair consent and never restores it after reconnect", async () => {
  const shareOwner = await user();
  const reader = await user();
  const unrelated = await user();
  const pendingReader = await user();
  const declinedReader = await user();
  const cancelledReader = await user();
  const incompleteReader = await user();
  const vpReader = await user(college, "vp");
  const crossCollege = await user("dna-other-campus");
  await db.doc(`colleges/${college}/studentOnboarding/${incompleteReader.uid}`).update({ introComplete: false });

  const saved = await call("saveDNAAnswer", shareOwner, {
    ...input(0),
    response: { ...emptyResponse("style.q08"), text: "A deliberately shared synthetic answer" },
  });
  assert.equal(saved.revision, 1);
  const read = (actor, ownerUid = shareOwner.uid, audience = "connections") =>
    call("readSharedDNA", actor, { collegeId: college, ownerUid, audience });
  await deny(read(reader)); // no relationship, even though the owner has an answer

  await call("sendConnectionRequest", shareOwner, { collegeId: college, targetUid: pendingReader.uid });
  const pendingPairId = createHash("sha256")
    .update(`${college}\0${[shareOwner.uid, pendingReader.uid].sort()[0]}\0${[shareOwner.uid, pendingReader.uid].sort()[1]}`)
    .digest("hex");
  createdRelationships.add(`colleges/${college}/connections/${pendingPairId}`);
  await deny(read(pendingReader)); // pending never grants access
  const trackPair = (otherUid) => createdRelationships.add(
    `colleges/${college}/connections/${createHash("sha256")
      .update(`${college}\0${[shareOwner.uid, otherUid].sort()[0]}\0${[shareOwner.uid, otherUid].sort()[1]}`)
      .digest("hex")}`,
  );
  trackPair(declinedReader.uid);
  await call("sendConnectionRequest", shareOwner, { collegeId: college, targetUid: declinedReader.uid });
  await call("respondConnectionRequest", declinedReader, { collegeId: college, senderUid: shareOwner.uid, decision: "decline" });
  await deny(read(declinedReader));
  trackPair(cancelledReader.uid);
  await call("sendConnectionRequest", shareOwner, { collegeId: college, targetUid: cancelledReader.uid });
  await call("cancelConnectionRequest", shareOwner, { collegeId: college, recipientUid: cancelledReader.uid });
  await deny(read(cancelledReader));
  const pairId = createHash("sha256")
    .update(`${college}\0${[shareOwner.uid, reader.uid].sort()[0]}\0${[shareOwner.uid, reader.uid].sort()[1]}`)
    .digest("hex");
  const pairPath = `colleges/${college}/connections/${pairId}`;
  createdRelationships.add(pairPath);
  await call("sendConnectionRequest", shareOwner, { collegeId: college, targetUid: reader.uid });
  await call("respondConnectionRequest", reader, { collegeId: college, senderUid: shareOwner.uid, decision: "accept" });
  assert.deepEqual((await read(reader)).answers, []); // acceptance alone never shares answers
  const accept = (revision, audience, operationId = `dna-share-${Date.now()}-${sequence++}`) => ({
    ...input(revision), questionId: "style.q08", audience, operationId,
  });
  const initialShare = accept(1, "connections", "dna-connection-share-retry-001");
  assert.equal((await call("shareDNAAnswer", shareOwner, initialShare)).revision, 2);
  assert.equal((await call("shareDNAAnswer", shareOwner, initialShare)).duplicate, true);
  const connectedRead = await read(reader);
  assert.deepEqual(connectedRead.answers, [{
    questionId: "style.q08",
    categoryTitle: catalogue.categories.find((item) => item.id === "style").title,
    prompt: catalogue.categories.find((item) => item.id === "style").questions.find((item) => item.id === "style.q08").prompt,
    answerLines: ["A deliberately shared synthetic answer"],
  }]);
  assert.deepEqual(Object.keys(connectedRead.answers[0]).sort(), ["answerLines", "categoryTitle", "prompt", "questionId"]);
  await deny(read(unrelated));
  await deny(read(vpReader));
  await deny(read(crossCollege));
  await deny(read(incompleteReader));
  const connectionProjection = `colleges/${college}/sharedDNA/${shareOwner.uid}/answers/style.q08`;
  await assertFails(getDocFromServer(doc(env.authenticatedContext(reader.uid).firestore(), connectionProjection)));

  // Switching audience replaces the projection atomically; only college readers may fetch it.
  await call("shareDNAAnswer", shareOwner, accept(2, "college"));
  await deny(read(unrelated)); // college-only consent never grants connection access
  assert.equal((await read(unrelated, shareOwner.uid, "college")).answers.length, 1);
  await assertSucceeds(getDocFromServer(doc(env.authenticatedContext(unrelated.uid).firestore(), connectionProjection)));
  await call("shareDNAAnswer", shareOwner, accept(3, "connections"));
  assert.equal((await read(reader)).answers.length, 1);

  // Editing and Skip both return to private and remove the projection.
  await call("saveDNAAnswer", shareOwner, {
    ...input(4), response: { ...emptyResponse("style.q08"), text: "Edited answer is private" },
  });
  assert.equal((await read(reader)).answers.length, 0);
  await call("shareDNAAnswer", shareOwner, accept(5, "connections"));
  await call("saveDNAAnswer", shareOwner, {
    ...input(6), response: { ...emptyResponse("style.q08"), state: "skipped" },
  });
  assert.equal((await read(reader)).answers.length, 0);
  await deny(call("shareDNAAnswer", shareOwner, accept(7, "connections")), "FAILED_PRECONDITION");

  // New acceptance after removal has a new generation and cannot revive consent.
  await call("saveDNAAnswer", shareOwner, {
    ...input(7), response: { ...emptyResponse("style.q08"), text: "Re-share is explicit" },
  });
  await call("shareDNAAnswer", shareOwner, accept(8, "connections"));
  assert.equal((await read(reader)).answers.length, 1);
  assert.equal((await call("removeConnection", reader, { collegeId: college, otherUid: shareOwner.uid })).status, "removed");
  assert.equal((await call("removeConnection", reader, { collegeId: college, otherUid: shareOwner.uid })).duplicate, true);
  await deny(read(reader));
  const removedAudienceRevision =
    (await db.doc(`colleges/${college}/privateDNA/${shareOwner.uid}`).get()).get("revision");
  await deny(
    call(
      "shareDNAAnswer",
      shareOwner,
      accept(removedAudienceRevision, "connections", "dna-share-removed-pair-001"),
    ),
    "FAILED_PRECONDITION",
  ); // a stale acceptedAt on a removed pair cannot enable a new share
  await call("sendConnectionRequest", reader, { collegeId: college, targetUid: shareOwner.uid });
  await call("respondConnectionRequest", shareOwner, { collegeId: college, senderUid: reader.uid, decision: "accept" });
  assert.deepEqual((await read(reader)).answers, []);
  await call("shareDNAAnswer", shareOwner, accept(9, "connections"));
  assert.equal((await read(reader)).answers.length, 1);
  await call("shareDNAAnswer", shareOwner, accept(10, "private"));
  assert.deepEqual((await read(reader)).answers, []); // explicit unshare removes the projection
  await call("shareDNAAnswer", shareOwner, accept(11, "connections"));
  assert.equal((await read(reader)).answers.length, 1);

  // Concurrent audience changes serialize on the private DNA revision.
  const racing = await Promise.allSettled([
    call("shareDNAAnswer", shareOwner, accept(12, "college", "dna-share-race-college-001")),
    call("shareDNAAnswer", shareOwner, accept(12, "connections", "dna-share-race-connections-001")),
  ]);
  assert.equal(racing.filter((item) => item.status === "fulfilled").length, 1);
  assert.equal(racing.filter((item) => item.status === "rejected").length, 1);
  assert.equal(racing.find((item) => item.status === "rejected").reason.code, "ABORTED");
  const latestRevision = (await db.doc(`colleges/${college}/privateDNA/${shareOwner.uid}`).get()).get("revision");
  const currentAudience = (await db.doc(`colleges/${college}/privateDNA/${shareOwner.uid}`).get()).get("responses.style.q08.visibility");
  if (currentAudience === "connections") assert.equal((await read(reader)).answers.length, 1);
  else assert.deepEqual((await read(reader)).answers, []);

  // A share racing with removal cannot leave a readable projection.
  const sharingDuringRemove = call("shareDNAAnswer", shareOwner, accept(latestRevision, "connections", "dna-share-remove-race-001"));
  const removing = call("removeConnection", reader, { collegeId: college, otherUid: shareOwner.uid });
  const [shareResult, removeResult] = await Promise.allSettled([sharingDuringRemove, removing]);
  assert.equal(removeResult.status, "fulfilled");
  if (shareResult.status === "rejected")
    assert.ok(["ABORTED", "FAILED_PRECONDITION", "PERMISSION_DENIED"].includes(shareResult.reason.code));
  await deny(read(reader));

  await db.doc(`colleges/${college}/members/${shareOwner.uid}`).update({ status: "rejected" });
  await deny(read(reader)); // owner membership revocation
  await db.doc(`colleges/${college}/members/${shareOwner.uid}`).update({ status: "approved" });
  await call("sendConnectionRequest", shareOwner, { collegeId: college, targetUid: reader.uid });
  await call("respondConnectionRequest", reader, { collegeId: college, senderUid: shareOwner.uid, decision: "accept" });
  const revisionBeforeReaderRevoke = (await db.doc(`colleges/${college}/privateDNA/${shareOwner.uid}`).get()).get("revision");
  await call("shareDNAAnswer", shareOwner, accept(revisionBeforeReaderRevoke, "connections", "dna-share-reader-revoke-001"));
  await db.doc(`colleges/${college}/studentOnboarding/${shareOwner.uid}`).update({ introComplete: false });
  await deny(read(reader)); // incomplete owner is denied on every read
  await deny(call("shareDNAAnswer", shareOwner, accept(revisionBeforeReaderRevoke + 1, "connections", "dna-share-owner-incomplete-001")));
  await db.doc(`colleges/${college}/studentOnboarding/${shareOwner.uid}`).update({ introComplete: true });
  await db.doc(`colleges/${college}/members/${reader.uid}`).update({ status: "rejected" });
  await deny(read(reader)); // reader membership revocation
  await db.doc(`colleges/${college}/members/${reader.uid}`).update({ status: "approved" });
});
