const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const babel = require("@babel/core");
const { createRequire } = require("node:module");
const file = path.resolve(__dirname, "../src/features/dna/data/catalogue.ts");
const code = babel.transformSync(fs.readFileSync(file, "utf8"), {
  filename: file,
  plugins: [
    require("@babel/plugin-transform-typescript"),
    require("@babel/plugin-transform-modules-commonjs"),
  ],
}).code;
const moduleRecord = { exports: {} };
new Function("require", "module", "exports", code)(
  createRequire(file),
  moduleRecord,
  moduleRecord.exports,
);
const {
  catalogue,
  catalogueVersion,
  validateCatalogue,
  validateResponse,
  emptyResponse,
  validateHighlights,
  progress,
  findCategory,
  optionsFor,
} = moduleRecord.exports;
const answer = (q, ids) => ({ ...emptyResponse(q.id), optionIds: ids });

test("canonical import is byte-identical; all 28 categories/290 prompts/280 tags/23 pools validate", () => {
  const source = path.resolve(
    __dirname,
    "../../../docs/content/dna-catalogue-v1/VibeCheck_DNA_Catalogue_v1.json",
  );
  assert.equal(
    fs.readFileSync(source, "utf8"),
    fs.readFileSync(path.resolve(file, "../catalogue.v1.json"), "utf8"),
  );
  assert.deepEqual(validateCatalogue(catalogue), []);
  assert.equal(catalogueVersion, "dna-catalogue-1.0.0-draft");
  assert.equal(new Set(catalogue.categories.map((c) => c.cluster)).size, 5);
});
test("duplicate IDs, missing pools, incorrect counts/options/limits and versions are rejected", () => {
  for (const corrupt of [
    (c) => {
      c.categories[1].id = c.categories[0].id;
    },
    (c) => {
      c.categories[0].questions.pop();
    },
    (c) => {
      c.categories.find((c) => c.id === "tech").questions[1].option_pool =
        "unknown";
    },
    (c) => {
      c.categories[0].questions[0].options[1].id =
        c.categories[0].questions[0].options[0].id;
    },
    (c) => {
      c.categories[0].questions[1].max_selections = 90;
    },
    (c) => {
      c.categories[0].questions[1].exact_selections = 7;
    },
    (c) => {
      c.policy.version = "unknown";
    },
    (c) => {
      c.categories[0].questions[0].allow_skip = false;
    },
  ]) {
    const changed = structuredClone(catalogue);
    corrupt(changed);
    assert.ok(validateCatalogue(changed).length);
  }
});
test("every prompt can be skipped; only Future Self requires exactly seven when answered", () => {
  for (const c of catalogue.categories)
    for (const q of c.questions) {
      assert.equal(
        validateResponse({ ...emptyResponse(q.id), state: "skipped" }),
        null,
      );
      if (q.type !== "text") {
        const ids = optionsFor(q).map((o) => o.id);
        if (q.id === "future.q01") {
          assert.equal(validateResponse(answer(q, ids.slice(0, 7))), null);
          assert.ok(validateResponse(answer(q, ids.slice(0, 6))));
          assert.ok(validateResponse(answer(q, ids.slice(0, 8))));
        } else {
          assert.equal(validateResponse(answer(q, ids.slice(0, 1))), null);
          assert.equal(
            validateResponse(answer(q, ids.slice(0, q.max_selections))),
            null,
          );
          if (ids.length > q.max_selections)
            assert.ok(
              validateResponse(answer(q, ids.slice(0, q.max_selections + 1))),
            );
        }
      }
    }
});
test("unknown IDs, duplicate choices, unsupported fields, invalid states/text and versions fail", () => {
  const q = catalogue.categories[0].questions[0],
    good = answer(q, [q.options[0].id]);
  for (const r of [
    { ...good, questionId: "unknown" },
    { ...good, version: "older" },
    { ...good, optionIds: [good.optionIds[0], good.optionIds[0]] },
    { ...good, optionIds: ["invented"] },
    { ...good, text: 4 },
    { ...good, state: "public" },
    { ...good, uid: "another-user" },
    { ...good, state: "skipped" },
  ])
    assert.ok(validateResponse(r));
  const written = catalogue.categories[0].questions.find(
    (q) => q.type === "text",
  );
  assert.equal(
    validateResponse({ ...emptyResponse(written.id), text: "a".repeat(400) }),
    null,
  );
  assert.ok(
    validateResponse({ ...emptyResponse(written.id), text: "a".repeat(401) }),
  );
  assert.ok(validateResponse({ ...emptyResponse(written.id), text: " " }));
});
test("named Other text is separate; None/Prefer not to say are exclusive, including inline options", () => {
  const q = findCategory("tech").questions[1],
    named = optionsFor(q)[0].id;
  assert.equal(
    validateResponse({
      ...emptyResponse(q.id),
      specialChoice: "other",
      otherText: "My own preference",
    }),
    null,
  );
  assert.equal(
    validateResponse({
      ...emptyResponse(q.id),
      specialChoice: "other",
      otherText: "My own preference",
      optionIds: [named],
    }),
    null,
  );
  assert.ok(
    validateResponse({ ...emptyResponse(q.id), specialChoice: "other" }),
  );
  for (const specialChoice of ["none", "prefer_not_to_say"]) {
    assert.equal(
      validateResponse({ ...emptyResponse(q.id), specialChoice }),
      null,
    );
    assert.ok(
      validateResponse({
        ...emptyResponse(q.id),
        specialChoice,
        optionIds: [named],
      }),
    );
    assert.ok(
      validateResponse({
        ...emptyResponse(q.id),
        specialChoice,
        otherText: "not allowed",
      }),
    );
  }
  const spiritual = findCategory("spirituality").questions[3],
    exclusive = spiritual.options.find((o) => o.label.startsWith("None")).id;
  assert.ok(
    validateResponse(answer(spiritual, [exclusive, spiritual.options[0].id])),
  );
});
test("progress distinguishes answers/skips/unanswered; zero-to-four highlights are explicitly selected", () => {
  const c = findCategory("future");
  assert.equal(progress(c, {}).state, "not_started");
  const skipped = Object.fromEntries(
    c.questions.map((q) => [
      q.id,
      { ...emptyResponse(q.id), state: "skipped" },
    ]),
  );
  assert.deepEqual(progress(c, skipped), {
    answered: 0,
    skipped: 10,
    resolved: 10,
    state: "resolved",
  });
  assert.equal(
    progress(c, { [c.questions[0].id]: skipped[c.questions[0].id] }).state,
    "in_progress",
  );
  const tags = c.suggested_interest_tags.map((t) => t.id);
  assert.equal(validateHighlights([]), null);
  assert.equal(validateHighlights(tags.slice(0, 4)), null);
  assert.ok(validateHighlights(tags.slice(0, 5)));
  assert.ok(validateHighlights([tags[0], tags[0]]));
  assert.ok(validateHighlights(["raw-written-answer"]));
});
test("catalogue routes reuse Profile ownership/hidden question bar and preserve intro/auth boundaries", () => {
  const routes = require("../src/navigation/studentRoutes.cjs");
  for (const route of [
    "Lab",
    "Categories",
    "Category",
    "Questions",
    "Result",
    "ProfileDNA",
    "ExploreTags",
  ])
    assert.equal(routes.STUDENT_ROUTE_OWNERS[route], "ProfileTab");
  assert.ok(routes.HIDDEN_TAB_BAR_ROUTES.has("Questions"));
  const state = fs.readFileSync(
    path.resolve(file, "../../state/CatalogueState.tsx"),
    "utf8",
  );
  assert.doesNotMatch(state, /AsyncStorage|localStorage|setDoc|httpsCallable/);
  assert.match(state, /memory.current.scope !== scope/);
  assert.match(state, /memory.current.value.revision !== revision/);
  assert.match(state, /auth.mode === ["']preview["']/);
  const ui = fs.readFileSync(
    path.resolve(file, "../../screens/CatalogueScreens.tsx"),
    "utf8",
  );
  assert.doesNotMatch(ui, /Â·|âœ|â€|\uFEFF/);
  const profile = fs.readFileSync(
    path.resolve(file, "../../../profile/screens/ProfileScreen.tsx"),
    "utf8",
  );
  assert.doesNotMatch(profile, /profile\.tags\.map|open\("tags"\)/);
  assert.match(profile, /highlights\.length.*\/4 highlights/);
});
