import assert from "node:assert/strict";
import { before, after, test } from "node:test";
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
async function user(c = college, role = "student", status = "approved") {
  const u = await auth.createUser({
    email: `dna-${Date.now()}-${sequence++}@demo.vibecheck.test`,
    password: "SyntheticDNA-2026!",
  });
  await db
    .doc(`colleges/${c}/members/${u.uid}`)
    .set({ collegeId: c, uid: u.uid, role, status });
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

test("explicit college sharing, connections disabled, revocation and owner membership revocation enforced", async () => {
  let revision = (await privateRef().get()).get("revision");
  const share = (audience) => ({
    ...input(revision),
    questionId: "style.q08",
    audience,
  });
  await deny(
    call("shareDNAAnswer", owner, share("connections")),
    "INVALID_ARGUMENT",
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
