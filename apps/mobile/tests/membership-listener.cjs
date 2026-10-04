const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const babel = require("@babel/core");
const file = path.resolve(
  __dirname,
  "../src/services/firebase/profileRepository.ts",
);
const code = babel.transformSync(fs.readFileSync(file, "utf8"), {
  filename: file,
  plugins: [
    require("@babel/plugin-transform-typescript"),
    require("@babel/plugin-transform-modules-commonjs"),
  ],
}).code;
function harness() {
  const state = { stops: 0, clears: 0, confirmed: [], errors: [] },
    record = { exports: {} };
  new Function(
    "require",
    "module",
    "exports",
    "setTimeout",
    "clearTimeout",
    code,
  )(
    (name) =>
      name === "firebase/firestore"
        ? {
            doc: (_, ...segments) => segments,
            onSnapshot: (ref, options, next, error) => {
              state.ref = ref;
              state.options = options;
              state.next = next;
              state.error = error;
              return () => state.stops++;
            },
          }
        : { requireFirebaseServices: () => ({ firestore: {} }) },
    record,
    record.exports,
    (callback, delay) => {
      state.deadline = callback;
      state.delay = delay;
      return 1;
    },
    () => state.clears++,
  );
  state.stop = record.exports.watchCollegeMembership(
    "campus",
    "owner",
    (value) => state.confirmed.push(value),
    (error) => state.errors.push(error),
  );
  return state;
}
test("cache-only missing membership is not trusted; offline deadline fails closed and stops listener", () => {
  const h = harness();
  h.next({ metadata: { fromCache: true }, exists: () => false });
  assert.deepEqual(h.confirmed, []);
  assert.equal(h.delay, 15000);
  h.deadline();
  assert.equal(h.errors[0].code, "unavailable");
  assert.equal(h.stops, 1);
  h.next({
    metadata: { fromCache: false },
    exists: () => true,
    data: () => ({ status: "approved" }),
  });
  assert.deepEqual(h.confirmed, []);
});
test("only server-confirmed membership or absence settles; cleanup cancels account listener", () => {
  const h = harness();
  assert.deepEqual(h.ref, ["colleges", "campus", "members", "owner"]);
  assert.equal(h.options.includeMetadataChanges, true);
  h.next({
    metadata: { fromCache: true },
    exists: () => true,
    data: () => ({ status: "approved" }),
  });
  assert.deepEqual(h.confirmed, []);
  h.next({
    metadata: { fromCache: false },
    exists: () => true,
    data: () => ({ status: "approved", role: "student" }),
  });
  assert.deepEqual(h.confirmed[0], {
    status: "approved",
    role: "student",
    collegeId: "campus",
    uid: "owner",
  });
  h.next({ metadata: { fromCache: false }, exists: () => false });
  assert.equal(h.confirmed[1], null);
  h.stop();
  h.deadline();
  assert.deepEqual(h.errors, []);
});
