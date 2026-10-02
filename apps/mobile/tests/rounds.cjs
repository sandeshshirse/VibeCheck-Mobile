const { chromium, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const fs = require("fs");
const { spawn } = require("child_process");
const server = spawn(
  "python",
  ["-m", "http.server", "8087", "--directory", "dist", "--bind", "127.0.0.1"],
  { stdio: "ignore" },
);
(async () => {
  let browser;
  try {
    await new Promise((r) => setTimeout(r, 600));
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
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const b = (n) => page.getByRole("button", { name: n, exact: true });
    const scan = async (n) => {
      const r = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      fs.writeFileSync(
        `qa/axe-round-${n}.json`,
        JSON.stringify(r.violations, null, 2),
      );
      expect(r.violations).toEqual([]);
    };
    const open = async () => {
      await b("Discover people").click();
      await b("View connection requests").click();
      if (await b("Accept request from Zoya Khan").count())
        await b("Accept request from Zoya Khan").click();
      await b("View mutual friends").click();
      await b("Explore a round with Zoya").click();
      await b("Invite to demo round").click();
    };
    await page.goto("http://127.0.0.1:8087");
    await page
      .getByRole("button", { name: "Explore existing UI", exact: true })
      .click();
    await open();
    await scan("lobby");
    await page.screenshot({ path: "qa/round-lobby.png" });
    await b("Simulate friend accepting").click();
    await expect(b("Lock my answer")).toBeDisabled();
    await scan("question");
    await page.screenshot({ path: "qa/round-question.png" });
    await page
      .getByRole("button", { name: /^My answer:/ })
      .first()
      .click();
    await b("Lock my answer").click();
    await expect(
      page.getByText("Zoya is still thinking", { exact: true }),
    ).toBeVisible();
    await expect(b("Compare our answers")).toHaveCount(0);
    await scan("waiting");
    await page.screenshot({ path: "qa/round-waiting.png" });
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
    await open();
    await expect(
      page.getByText("Zoya is still thinking", { exact: true }),
    ).toBeVisible();
    await b("Simulate friend locking answer").click();
    for (let i = 1; i < 10; i++) {
      if (i === 2) await b("Skip this question").click();
      else {
        await page
          .getByRole("button", { name: /^My answer:/ })
          .first()
          .click();
        await b("Lock my answer").click();
      }
      await b(
        i === 9 ? "Simulate lock & reveal" : "Simulate friend locking answer",
      ).click();
    }
    await expect(
      page.getByText("1 / 9 comparable answers match", { exact: true }),
    ).toBeVisible();
    await scan("result");
    await page.screenshot({ path: "qa/round-result.png" });
    await b("Compare our answers").click();
    await expect(page.getByText("You: Skipped", { exact: true })).toBeVisible();
    await scan("comparison");
    await page.screenshot({ path: "qa/round-comparison.png" });
    await b("Start another demo round").click();
    await b("Know Your Friend").click();
    await b("Simulate friend accepting").click();
    for (let i = 0; i < 10; i++) {
      await page
        .getByRole("button", { name: /^My answer:/ })
        .nth((i + 1) % 4)
        .click();
      await expect(b("Lock my answer")).toBeDisabled();
      await page
        .getByRole("button", { name: /^My prediction:/ })
        .nth((i + 2) % 4)
        .click();
      await b("Lock my answer").click();
      await b(
        i === 9 ? "Simulate lock & reveal" : "Simulate friend locking answer",
      ).click();
    }
    await expect(
      page.getByText("20 / 20 predictions correct", { exact: true }),
    ).toBeVisible();
    await page.screenshot({ path: "qa/round-prediction.png" });
    await b("Start another demo round").click();
    await b("Simulate friend accepting").click();
    for (let i = 0; i < 10; i++) {
      await b("Skip this question").click();
      await b(
        i === 9 ? "Simulate lock & reveal" : "Simulate friend locking answer",
      ).click();
    }
    await expect(
      page.getByText("No comparable answers. Try a round without skipping.", {
        exact: true,
      }),
    ).toBeVisible();
    await b("Start another demo round").click();
    await b("Simulate friend accepting").click();
    await page
      .getByRole("button", { name: /^My answer:/ })
      .first()
      .click();
    await page.evaluate(() => {
      window.originalSet = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k.includes("round-demo")) throw Error("test");
        return window.originalSet.call(this, k, v);
      };
    });
    await b("Lock my answer").click();
    await expect(page.getByRole("alert")).toContainText(
      "Could not save this step",
    );
    await expect(b("Lock my answer")).toBeEnabled();
    await page.evaluate(() => (Storage.prototype.setItem = window.originalSet));
    await b("Lock my answer").click();
    await page.setViewportSize({ width: 320, height: 720 });
    await scan("narrow");
    await b("Simulate friend locking answer").focus();
    await page.keyboard.press("Enter");
    await expect(page.getByText(/QUESTION 2 \/ 10/)).toBeVisible();
    expect(errors).toEqual([]);
    fs.writeFileSync(
      "qa/round-verification.json",
      JSON.stringify(
        {
          passed: true,
          checks: [
            "10-question barrier",
            "skip denominator",
            "both prediction directions",
            "zero denominator",
            "waiting reload",
            "failed-write retry",
            "keyboard",
            "320px",
            "axe five screens",
          ],
          errors,
        },
        null,
        2,
      ),
    );
    console.log("Friend round UI checks passed");
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
