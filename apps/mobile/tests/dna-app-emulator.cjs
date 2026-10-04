const { chromium, expect: baseExpect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { spawn } = require("node:child_process");
const { createRequire } = require("node:module");
const fs = require("node:fs");
const backendRequire = createRequire(
  require("node:path").resolve(
    __dirname,
    "../../../backend/functions/package.json",
  ),
);
const { initializeApp } = backendRequire("firebase-admin/app");
const { getFirestore } = backendRequire("firebase-admin/firestore");
const project = "demo-vibecheck-local",
  college = "dna-demo-campus";
if (
  process.env.GCLOUD_PROJECT !== project ||
  process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080" ||
  process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099"
)
  throw new Error("Demo emulator environment required.");
const admin = initializeApp({ projectId: project }, "dna-browser"),
  db = getFirestore(admin);
const server = spawn(
  "python",
  ["-m", "http.server", "8097", "--directory", "dist", "--bind", "127.0.0.1"],
  { stdio: "ignore" },
);
const expect = baseExpect.configure({ timeout: 90000 });
const catalogue = require("../src/features/dna/data/catalogue.v1.json");
const checks = [];
async function browserRead(page, label, collectionPath) {
  return page.evaluate(
    async ({ label, collectionPath, project }) => {
      const auth = await fetch(
        "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key",
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            email: `dna-${label}@demo.vibecheck.test`,
            password: "SyntheticDNA-2026!",
            returnSecureToken: true,
          }),
        },
      );
      const token = (await auth.json()).idToken;
      if (!token) throw new Error("Synthetic browser authentication failed.");
      const response = await fetch(
        `http://127.0.0.1:8080/v1/projects/${project}/databases/(default)/documents/${collectionPath}`,
        { headers: { authorization: `Bearer ${token}` } },
      );
      return response.status;
    },
    { label, collectionPath, project },
  );
}
async function login(page, label) {
  await expect(
    page.getByRole("button", { name: "Sign in with Google", exact: true }),
  ).toBeVisible();
  await page.evaluate(
    ({ college, label }) =>
      localStorage.setItem(
        `vibecheck.firebase.selected-college.v1:dna-demo-${label}`,
        college,
      ),
    { college, label },
  );
  await page
    .getByLabel("Test account email", { exact: true })
    .fill(`dna-${label}@demo.vibecheck.test`);
  await page
    .getByLabel("Test account password", { exact: true })
    .fill("SyntheticDNA-2026!");
  await page
    .getByRole("button", { name: "Sign in to local emulator", exact: true })
    .click();
  await expect(page.getByLabel("Profile tab", { exact: true })).toBeVisible();
  await page.getByLabel("Profile tab", { exact: true }).click();
}
async function logout(page) {
  await page.getByLabel("Profile tab", { exact: true }).click();
  await page
    .getByRole("button", { name: "Open profile menu", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Settings and privacy", exact: true })
    .click();
  await page.getByRole("button", { name: "Logout", exact: true }).click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("button", {
      name: "Sign in to local emulator",
      exact: true,
    }),
  ).toBeVisible();
}
async function openQuestion(page, category, number) {
  await page
    .getByRole("button", { name: "Open my Vibe DNA", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Open my DNA Lab", exact: true })
    .click();
  await page
    .getByRole("button", { name: `Explore ${category.title}`, exact: true })
    .click();
  await page
    .getByRole("button", { name: `Open prompt ${number}`, exact: true })
    .click();
}
(async () => {
  let browser;
  let currentPage;
  try {
    await new Promise((r) => setTimeout(r, 500));
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH,
      headless: true,
      args: ["--no-sandbox", "--disable-gpu"],
    });
    const context = await browser.newContext({
      viewport: { width: 390, height: 950 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage(),
      errors = [];
    currentPage = page;
    page.on("pageerror", (e) => errors.push(e.message));
    const button = (name) => page.getByRole("button", { name, exact: true });
    await page.goto("http://127.0.0.1:8097");
    await login(page, "student");
    await expect(
      page.getByText(
        "No highlights chosen. Pick up to four; answers are never added automatically.",
        { exact: true },
      ),
    ).toBeVisible();
    const style = catalogue.categories.find((c) => c.id === "style");
    await openQuestion(page, style, 8);
    const input = page.getByLabel("Your written response", { exact: true });
    await input.fill("Synthetic Stage B private text");
    let blockNextAnswer = true;
    await page.route("**/us-central1/saveDNAAnswer", (route) => {
      if (blockNextAnswer) {
        blockNextAnswer = false;
        return route.abort("failed");
      }
      return route.continue();
    });
    await button("Next prompt").click();
    await expect(page.getByRole("alert")).toContainText("not confirmed");
    await expect(input).toHaveValue("Synthetic Stage B private text");
    await button("Retry DNA save").click();
    await expect(
      page.getByText("Prompt 9 of 10 · optional", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Saved answer for prompt 8.", { exact: true }),
    ).toBeVisible();
    await button("Previous prompt").click();
    await expect(input).toHaveValue("Synthetic Stage B private text");
    await button("Share saved answer with college students").click();
    await button("Confirm sharing choice").click();
    await expect(button("Make saved answer private")).toBeVisible();
    const projection = `colleges/${college}/sharedDNA/dna-demo-student/answers/style.q08`;
    expect(await browserRead(page, "other", projection)).toBe(200);
    expect(await browserRead(page, "vp", projection)).toBe(403);
    await button("Make saved answer private").click();
    await button("Confirm sharing choice").click();
    await expect(
      button("Share saved answer with college students"),
    ).toBeVisible();
    expect([403, 404]).toContain(await browserRead(page, "other", projection));
    for (const label of ["other", "vp"])
      expect(
        await browserRead(
          page,
          label,
          `colleges/${college}/privateDNA/dna-demo-student`,
        ),
      ).toBe(403);
    checks.push(
      "interrupted answer save/Retry retains draft; confirmed sharing/revocation; browser REST denies other-student/VP private reads and VP shared reads",
    );
    await button("Go back").click();
    await button("Go back").click();
    await button("Go back").click();
    await button("Go back").click();
    await button("Choose DNA highlights").click();
    const tags = catalogue.categories[0].suggested_interest_tags.slice(0, 4);
    for (const t of tags) await button(`Choose ${t.label}`).click();
    let blockedHighlights = false;
    await page.route("**/us-central1/saveDNAHighlights", (route) => {
      if (!blockedHighlights) {
        blockedHighlights = true;
        return route.abort("failed");
      }
      return route.continue();
    });
    await button("Save highlights").click();
    await expect(page.getByRole("alert")).toContainText("not confirmed");
    await button("Save highlights").click();
    for (const t of tags)
      await expect(page.getByText(t.label, { exact: true })).toBeVisible();
    await page.reload();
    await page.getByLabel("Profile tab", { exact: true }).click();
    for (const t of tags)
      await expect(page.getByText(t.label, { exact: true })).toBeVisible();
    await openQuestion(page, style, 8);
    await expect(input).toHaveValue("Synthetic Stage B private text");
    await button("Next prompt").click();
    blockNextAnswer = true;
    await button("Skip this prompt").click();
    await expect(page.getByRole("alert")).toContainText("not confirmed");
    await button("Retry DNA save").click();
    await expect(
      page.getByText("Prompt 10 of 10 · optional", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("Saved skip for prompt 9.", { exact: true }),
    ).toBeVisible();
    await button("Go back").click();
    await expect(
      page.getByText("1 answered · 1 skipped", { exact: true }),
    ).toBeVisible();
    await page.reload();
    await expect(page.getByLabel("Profile tab", { exact: true })).toBeVisible();
    await page.getByLabel("Profile tab", { exact: true }).click();
    for (const t of tags)
      await expect(page.getByText(t.label, { exact: true })).toBeVisible();
    await openQuestion(page, style, 8);
    await expect(input).toHaveValue("Synthetic Stage B private text");
    await button("Go back").click();
    await expect(
      page.getByText("1 answered · 1 skipped", { exact: true }),
    ).toBeVisible();
    await button("Go back").click();
    await button("Go back").click();
    await button("Go back").click();
    await logout(page);
    await login(page, "other");
    await expect(
      page.getByText(
        "No highlights chosen. Pick up to four; answers are never added automatically.",
        { exact: true },
      ),
    ).toBeVisible();
    await openQuestion(page, style, 8);
    await expect(input).toHaveValue("");
    await input.fill("Unsaved other-account draft");
    await button("Go back").click();
    await button("Go back").click();
    await button("Go back").click();
    await button("Go back").click();
    await logout(page);
    await login(page, "student");
    for (const t of tags)
      await expect(page.getByText(t.label, { exact: true })).toBeVisible();
    await openQuestion(page, style, 8);
    await expect(input).toHaveValue("Synthetic Stage B private text");
    await button("Go back").click();
    await expect(
      page.getByText("1 answered · 1 skipped", { exact: true }),
    ).toBeVisible();
    await button("Open prompt 8").click();
    checks.push(
      "answers/skips/four highlights refresh and sign-in restore; account switch isolates unsaved drafts",
    );
    // A second client changes this answer while the first has an unsaved edit.
    await input.fill("Stale browser edit");
    const peer = await context.newPage();
    await peer.goto("http://127.0.0.1:8097");
    await peer.getByLabel("Profile tab", { exact: true }).click();
    await openQuestion(peer, style, 8);
    await peer
      .getByLabel("Your written response", { exact: true })
      .fill("Synthetic concurrent winner");
    await peer
      .getByRole("button", { name: "Next prompt", exact: true })
      .click();
    await expect(
      peer.getByText("Prompt 9 of 10 · optional", { exact: true }),
    ).toBeVisible();
    await button("Next prompt").click();
    await expect(page.getByRole("alert")).toContainText("another session");
    await expect(input).toHaveValue("Stale browser edit");
    await button("Reload latest answer").click();
    await expect(input).toHaveValue("Synthetic concurrent winner");
    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(axe.violations).toEqual([]);
    await page.screenshot({
      path: "qa/dna-stage-b-question.png",
      fullPage: true,
    });
    const ownerRecord = db.doc(
      `colleges/${college}/privateDNA/dna-demo-student`,
    );
    await ownerRecord.update({ version: "synthetic-invalid-version" });
    await expect(page.getByRole("alert")).toContainText(
      "scope or version is invalid",
    );
    await expect(
      page.getByLabel("Your written response", { exact: true }),
    ).not.toBeVisible();
    await button("Retry DNA loading").click();
    await ownerRecord.update({ version: catalogue.policy.version });
    await expect(input).toHaveValue("Synthetic concurrent winner");
    checks.push(
      "malformed saved record fails closed; loading Retry restores server-confirmed answer without stale draft",
    );
    await db
      .doc(`colleges/${college}/members/dna-demo-student`)
      .update({ status: "rejected" });
    await expect(
      page.getByLabel("Profile tab", { exact: true }),
    ).not.toBeVisible();
    await expect(
      page.getByLabel("Your written response", { exact: true }),
    ).not.toBeVisible();
    await db
      .doc(`colleges/${college}/members/dna-demo-student`)
      .update({ status: "approved" });
    await expect(page.getByLabel("Profile tab", { exact: true })).toBeVisible();
    checks.push(
      "concurrent stale edit rejected; reload latest; membership revocation removes student/private answer screens; Axe passed",
    );
    expect(errors).toEqual([]);
    fs.writeFileSync(
      "qa/dna-stage-b-verification.json",
      JSON.stringify(
        {
          passed: true,
          project,
          recordedAt: new Date().toISOString(),
          exportBundles: fs
            .readdirSync("dist/_expo/static/js/web")
            .filter((name) => name.endsWith(".js")),
          scope: "browser/emulator synthetic only; native pending",
          checks,
        },
        null,
        2,
      ),
    );
    console.log("DNA Stage B browser integration passed:", checks);
  } catch (e) {
    await currentPage?.screenshot({
      path: "qa/dna-stage-b-failure.png",
      fullPage: true,
    });
    console.error(e);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server.kill();
    await backendRequire("firebase-admin/app").deleteApp(admin);
  }
})();
