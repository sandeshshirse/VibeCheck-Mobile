const { chromium, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const fs = require("fs");
const { spawn } = require("child_process");
const server = spawn(
  "python",
  ["-m", "http.server", "8094", "--directory", "dist", "--bind", "127.0.0.1"],
  { stdio: "ignore" },
);
(async () => {
  let browser;
  try {
    await new Promise((r) => setTimeout(r, 500));
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH,
      headless: true,
      args: [
        "--no-sandbox",
        "--single-process",
        "--no-zygote",
        "--disable-gpu",
        "--disable-software-rasterizer",
      ],
    });
    const context = await browser.newContext({
        viewport: { width: 390, height: 1000 },
        reducedMotion: "reduce",
      }),
      page = await context.newPage(),
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const b = (n) => page.getByRole("button", { name: n, exact: true });
    const scan = async (n) => {
      const r = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      fs.writeFileSync(
        `qa/axe-duel-${n}.json`,
        JSON.stringify(r.violations, null, 2),
      );
      expect(r.violations).toEqual([]);
    };
    const snap = async (n) => {
      await scan(n);
      await page.screenshot({ path: `qa/duel-${n}.png` });
    };
    await page.goto("http://127.0.0.1:8094");
    await page
      .getByRole("button", { name: "Explore existing UI", exact: true })
      .click();
    await b("Explore expanded Duel").click();
    await snap("start");
    await b("How duels work").click();
    await scan("help");
    await page.keyboard.press("Escape");
    await b("Start a duel").click();
    await snap("categories");
    await b("Choose Custom Mix duel").click();
    await b("Mix Life & Values").click();
    await expect(b("Choose an opponent")).toBeDisabled();
    await b("Mix Life & Values").click();
    await b("Choose Life & Values duel").click();
    await b("Choose an opponent").click();
    await snap("opponents");
    await b("Show Friends duel opponents").click();
    await expect(
      page
        .getByText("A mutual hello first.", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    await b("Show sample duel opponents").click();
    await b("Show Random duel opponents").click();
    await expect(b("Pick a random opponent")).toBeVisible();
    await b("Show Sample duel opponents").click();
    await b("Choose Riya Shah for duel").click();
    await snap("lobby");
    await b("Reveal after each question").click();
    await b("Enable practice timer").click();
    await b("Start sample duel").click();
    await b("Pause practice timer").click();
    await snap("question");
    await expect(b("Lock duel answer")).toBeDisabled();
    await page
      .getByRole("button", { name: /^My duel answer:/ })
      .first()
      .click();
    await page.evaluate(() => {
      window.orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k.includes("duels-preview")) throw Error("test");
        return window.orig.call(this, k, v);
      };
    });
    await b("Lock duel answer").click();
    await expect(page.getByRole("alert")).toContainText(
      "Could not save this duel step",
    );
    await expect(
      page.getByRole("button", { name: /^My duel answer:/ }).first(),
    ).toHaveAttribute("aria-pressed", "true");
    await page.evaluate(() => (Storage.prototype.setItem = window.orig));
    await b("Lock duel answer").click();
    await snap("reveal");
    await expect(
      page
        .getByText("Trust & honesty", { exact: true })
        .filter({ visible: true }),
    ).toHaveCount(0);
    await expect(
      page
        .getByText("You: Trust & honesty", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    await b("Next duel question").click();
    await page.reload();
    await expect
      .poll(
        async () =>
          (await page
            .getByRole("button", { name: "Explore existing UI", exact: true })
            .isVisible()) ||
          (await page
            .getByRole("button", { name: "Edit profile", exact: true })
            .isVisible()),
        { timeout: 10000 },
      )
      .toBe(true);
    if (
      await page
        .getByRole("button", { name: "Explore existing UI", exact: true })
        .isVisible()
    )
      await page
        .getByRole("button", { name: "Explore existing UI", exact: true })
        .click();
    await b("Explore expanded Duel").click();
    await b("Resume my duel").click();
    await expect(
      page.getByRole("heading", { name: "QUESTION 2/10" }),
    ).toBeVisible();
    for (let i = 1; i < 10; i++) {
      if (i === 2) await b("Skip duel question").click();
      else {
        await page
          .getByRole("button", { name: /^My duel answer:/ })
          .first()
          .click();
        await b("Lock duel answer").click();
      }
      await b(i === 9 ? "See duel result" : "Next duel question").click();
    }
    await snap("result");
    await expect(
      page
        .getByText("3 / 9 comparable choices match", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    await b("Compare all duel answers").click();
    await expect(
      page
        .getByText("You: Trust & honesty", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    await b("Next answer comparison").click();
    await b("Go back").click();
    await b("View duel leaderboard").click();
    await snap("leaderboard");
    await expect(
      page
        .getByText("30 local points · 1 completed duels", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    await b("Show Friends leaderboard").click();
    await expect(
      page.getByText(/No mutual friends yet/).filter({ visible: true }),
    ).toBeVisible();
    await b("Show Tribes leaderboard").click();
    await b("Leaderboard topic coding").click();
    await scan("board-filter");
    await page.setViewportSize({ width: 320, height: 720 });
    await scan("narrow");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= 320),
    ).toBe(true);
    await page.setViewportSize({ width: 390, height: 1000 });
    await b("Duel home").click();
    await b("Start a duel").click();
    await b("Choose Custom Mix duel").click();
    await b("Choose an opponent").click();
    await b("Choose Kabir Mehta for duel").click();
    await b("Duel mode prediction").click();
    await b("Start sample duel").click();
    await page
      .getByRole("button", { name: /^My duel answer:/ })
      .first()
      .click();
    await expect(b("Lock duel answer")).toBeDisabled();
    await page
      .getByRole("button", { name: /^My duel prediction:/ })
      .first()
      .click();
    await b("Lock duel answer").click();
    await expect(
      page.getByRole("heading", { name: "LOCKED IN. NO SPOILERS." }),
    ).toBeVisible();
    await expect(
      page.getByText(/^Kabir:/).filter({ visible: true }),
    ).toHaveCount(0);
    await b("Next duel question").click();
    await b("Duel home").click();
    await b("Start a duel").click();
    await b("Choose an opponent").click();
    await b("Choose Dev Kulkarni for duel").click();
    await b("Start sample duel").click();
    await expect(
      page.getByRole("dialog", { name: "Start a new duel?" }),
    ).toBeVisible();
    await b("Keep my current duel").click();
    await b("Duel home").click();
    await b("Resume my duel").click();
    for (let i = 1; i < 10; i++) {
      await b("Skip duel question").click();
      await b(i === 9 ? "See duel result" : "Next duel question").click();
    }
    await expect(
      page
        .getByText("0 / 2 predictions correct", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    await page.reload();
    await expect
      .poll(
        async () =>
          (await page
            .getByRole("button", { name: "Explore existing UI", exact: true })
            .isVisible()) ||
          (await page
            .getByRole("button", { name: "Edit profile", exact: true })
            .isVisible()),
        { timeout: 10000 },
      )
      .toBe(true);
    if (
      await page
        .getByRole("button", { name: "Explore existing UI", exact: true })
        .isVisible()
    )
      await page
        .getByRole("button", { name: "Explore existing UI", exact: true })
        .click();
    await b("Explore expanded Duel").click();
    await b("View my last duel").click();
    await b("View duel leaderboard").click();
    await expect(
      page
        .getByText("30 local points · 2 completed duels", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => document.activeElement !== document.body),
    ).toBe(true);
    expect(errors).toEqual([]);
    fs.writeFileSync(
      "qa/duel-verification.json",
      JSON.stringify(
        {
          checks: [
            "Eight connected screens and doodles",
            "Custom mix guard",
            "Empty friends and random selection",
            "Timer pause",
            "Storage failure preserves choices",
            "Open reveal and private reveal modes",
            "Resume saved question",
            "Ten-question scoring, skip exclusion",
            "Post-result answer comparison",
            "Replace unfinished confirmation",
            "Prediction validation",
            "History survives reload, no duplicate results",
            "Narrow layout, keyboard, reduced motion",
            "Eleven accessibility scans",
          ],
          runtimeErrors: errors,
        },
        null,
        2,
      ),
    );
    console.log("Expanded Duel checks passed");
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
