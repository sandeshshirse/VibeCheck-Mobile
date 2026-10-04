const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const babel = require("@babel/core");
const { createRequire } = require("node:module");
const { pathToFileURL } = require("node:url");
const test = require("node:test");
const file = path.resolve(__dirname, "../src/navigation/webLinking.ts");
const code = babel.transformSync(fs.readFileSync(file, "utf8"), {
  filename: file,
  plugins: [
    require("@babel/plugin-transform-typescript"),
    require("@babel/plugin-transform-modules-commonjs"),
  ],
}).code;
const loader = (async () => {
  const base = path.resolve(
    __dirname,
    "../node_modules/@react-navigation/core/lib/module",
  );
  const { getStateFromPath } = await import(
    pathToFileURL(path.join(base, "getStateFromPath.js"))
  );
  const { getPathFromState } = await import(
    pathToFileURL(path.join(base, "getPathFromState.js"))
  );
  const record = { exports: {} },
    requireLocal = createRequire(file);
  new Function("require", "module", "exports", code)(
    (name) =>
      name === "@react-navigation/native"
        ? { getStateFromPath, getPathFromState }
        : requireLocal(name),
    record,
    record.exports,
  );
  return record.exports.createWebLinking;
})();
const leaf = (state) => {
  let route = state.routes.at(-1);
  while (route.state) route = route.state.routes.at(-1);
  return route;
};
test("URLs cannot open student/VP/preview screens under another trusted root gate", async () => {
  const create = await loader;
  for (const gate of [
    "EntrySignIn",
    "EntryColleges",
    "EntryPending",
    "EntryRejected",
    "EntryProfile",
    "StudentSetupError",
    "VPDashboard",
  ]) {
    const link = create(gate, []);
    assert.equal(
      link.getStateFromPath("/student/profile", link.config),
      undefined,
    );
    assert.equal(
      link.getStateFromPath("/preview-welcome", link.config),
      undefined,
    );
  }
  assert.equal(create("AuthLoading", []).enabled, false);
  assert.equal(create("StudentSetupLoading", []).enabled, false);
  const link = create("StudentTabs", []);
  assert.equal(link.getStateFromPath("/vp-dashboard", link.config), undefined);
  assert.equal(
    link.getStateFromPath("/student/profile/preview-welcome", link.config),
    undefined,
  );
});
test("direct details have owning-tab roots; queries cannot inject private data", async () => {
  const link = (await loader)("StudentTabs", []);
  const state = link.getStateFromPath(
    "/student/profile/questions?id=future&index=8&bio=private&uid=other&approved=true",
    link.config,
  );
  assert.equal(leaf(state).name, "Questions");
  assert.deepEqual(leaf(state).params, { id: "future", index: 8 });
  const tab = state.routes[0].state.routes.at(-1);
  assert.equal(tab.name, "ProfileTab");
  assert.equal(tab.state.routes[0].name, "Profile");
  leaf(state).params.bio = "private";
  const url = link.getPathFromState(state, link.config);
  assert.match(url, /id=future/);
  assert.doesNotMatch(url, /bio|private|uid|approved/);
  const invalid = link.getStateFromPath(
    "/student/profile/category?id=%3Cscript%3E&index=-1",
    link.config,
  );
  assert.deepEqual(leaf(invalid).params, {});
});
