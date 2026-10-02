const { chromium, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const fs = require("fs");
const { spawn } = require("child_process");
const server = spawn(
  "python",
  ["-m", "http.server", "8092", "--directory", "dist", "--bind", "127.0.0.1"],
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
    });
    const page = await context.newPage(),
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const b = (n) => page.getByRole("button", { name: n, exact: true });
    const scan = async (n) => {
      const r = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(r.violations).toEqual([]);
      fs.writeFileSync(
        `qa/axe-dnaextra-${n}.json`,
        JSON.stringify(r.violations),
      );
    };
    const open = async () => {
      await b("Open my Vibe DNA").click();
      await b("Open DNA overview and tools").click();
    };
    await page.goto("http://127.0.0.1:8092");
    await page
      .getByRole("button", { name: "Explore existing UI", exact: true })
      .click();
    await open();
    await expect(
      page.getByText("0 / 12 sample questions answered", { exact: true }),
    ).toBeVisible();
    await scan("overview");
    await page.screenshot({ path: "qa/dna-extra-overview.png" });
    await b("Edit my DNA descriptions").click();
    await scan("edit");
    await page.screenshot({ path: "qa/dna-extra-edit.png" });
    await b("Creativity: Very like me").click();
    await b("Go back").click();
    await expect(
      page.getByRole("dialog", { name: "Keep your DNA changes?" }),
    ).toBeVisible();
    await b("Keep editing DNA").click();
    await b("Empathy: Often me").click();
    await page.evaluate(() => {
      window.orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k.includes("dna-self-description")) throw Error("test");
        return window.orig.call(this, k, v);
      };
    });
    await b("Save DNA descriptions").click();
    await expect(page.getByRole("alert")).toContainText(
      "Could not save your descriptions",
    );
    await expect(b("Creativity: Very like me")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.evaluate(() => (Storage.prototype.setItem = window.orig));
    await b("Save DNA descriptions").click();
    await expect(
      page.getByText("Creativity", { exact: true }).filter({ visible: true }),
    ).toBeVisible();
    await b("View DNA by category").click();
    await scan("categories");
    await page.screenshot({ path: "qa/dna-extra-categories.png" });
    await b("View Personality DNA").click();
    await expect(
      page.getByText("Very like me", { exact: true }).filter({ visible: true }),
    ).toBeVisible();
    await b("View Values DNA").click();
    await expect(
      page.getByText("Often me", { exact: true }).filter({ visible: true }),
    ).toBeVisible();
    await b("View Lifestyle DNA").click();
    await expect(
      page.getByText("Not set", { exact: true }).filter({ visible: true }),
    ).toHaveCount(2);
    await b("View Interests DNA").click();
    await b("Open Coding DNA category").click();
    await expect(b("Start mini round")).toBeVisible();
    await b("Go back").click();
    await b("Go back").click();
    await b("Explore compatibility rings").click();
    await scan("rings");
    await page.screenshot({ path: "qa/dna-extra-rings.png" });
    await expect(
      page
        .getByText("3 shared profile tags · 0 shared explored categories", {
          exact: true,
        })
        .filter({ visible: true }),
    ).toBeVisible();
    await b("Explore Riya Shah from compatibility rings").click();
    await expect(b("Send request to Riya Shah")).toBeVisible();
    await b("Go back").click();
    await b("Go back").click();
    await b("Open mini DNA preview").click();
    await scan("mini");
    await page.screenshot({ path: "qa/dna-extra-mini.png" });
    await expect(b("Hide my mini DNA categories")).toHaveCount(0);
    await b("Reveal my mini DNA categories").dblclick();
    await expect(b("Hide my mini DNA categories")).toBeVisible();
    await page.setViewportSize({ width: 320, height: 720 });
    await scan("narrow");
    await b("Go back").click();
    await b("Edit my DNA descriptions").click();
    await b("Clear Creativity description").click();
    await b("Go back").click();
    await b("Discard DNA changes").click();
    await b("Edit my DNA descriptions").click();
    await expect(b("Creativity: Very like me")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await b("Clear Creativity description").click();
    await b("Save DNA descriptions").click();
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
    await b("Edit my DNA descriptions").click();
    await expect(b("Creativity: Very like me")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await expect(b("Empathy: Often me")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await b("Empathy: Very like me").focus();
    await page.keyboard.press("Enter");
    await expect(b("Empathy: Very like me")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(errors).toEqual([]);
    fs.writeFileSync(
      "qa/dna-extra-verification.json",
      JSON.stringify(
        {
          passed: true,
          checks: [
            "coverage not strength",
            "rating save/clear/reload",
            "save failure retry",
            "dirty back guard/discard",
            "four grouped views",
            "shared tags not percentage",
            "mini web hidden/double tap",
            "320px/keyboard",
            "six axe scans",
          ],
          errors,
        },
        null,
        2,
      ),
    );
    console.log("DNA extension checks passed");
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
