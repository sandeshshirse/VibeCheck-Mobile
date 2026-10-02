const { chromium, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const fs = require("fs");
const { spawn } = require("child_process");
const server = spawn(
  "python",
  ["-m", "http.server", "8090", "--directory", "dist", "--bind", "127.0.0.1"],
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
        `qa/axe-profileflow-${n}.json`,
        JSON.stringify(r.violations),
      );
    };
    await page.goto("http://127.0.0.1:8090");
    await page
      .getByRole("button", { name: "Explore existing UI", exact: true })
      .click();
    await b("Open my Vibe DNA").waitFor();
    await scan("profile");
    await page.screenshot({ path: "qa/profile-updated.png" });
    await b("Open my Vibe DNA").click();
    await scan("dna");
    await page.screenshot({ path: "qa/profile-dna-card.png" });
    await expect(b("Open Coding in DNA web")).toHaveCount(0);
    await b("Reveal my DNA categories").click();
    await expect(b("Open Coding in DNA web")).toHaveCount(0);
    await b("Reveal my DNA categories").dblclick();
    await expect(b("Open Coding in DNA web")).toBeVisible();
    await page.screenshot({ path: "qa/profile-dna-revealed.png" });
    await b("Hide my DNA categories").click();
    const card = await b("Reveal my DNA categories").boundingBox();
    await page.mouse.move(card.x + card.width / 2, card.y + card.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(650);
    await page.mouse.up();
    await expect(b("Open Coding in DNA web")).toBeVisible();
    await b("Go back").click();
    await b("Explore and edit interest tags").click();
    await b("Add custom profile tag").click();
    await b("Add tag to my draft").click();
    await expect(page.getByRole("alert")).toContainText("Use a new tag");
    await page
      .getByRole("textbox", { name: "Custom profile tag" })
      .fill("Stargazing");
    await b("Add tag to my draft").click();
    await b("Remove Stargazing from top tags").click();
    await scan("tags");
    await page.screenshot({ path: "qa/profile-explore-tags.png" });
    await page
      .getByRole("textbox", { name: "Search tags or interests" })
      .fill("zzzz");
    await expect(b("Show all tags")).toBeVisible();
    await b("Clear tag search").click();
    await expect(
      page.getByRole("textbox", { name: "Search tags or interests" }),
    ).toBeFocused();
    await b("Choose a category").click();
    await scan("picker");
    await page.screenshot({ path: "qa/profile-category-picker.png" });
    await page.keyboard.press("Escape");
    await expect(b("Choose a category")).toBeFocused();
    await b("Choose a category").click();
    await b("Choose Coding category").click();
    await expect(b("Start mini round")).toBeVisible();
    await b("Go back").click();
    await b("Select Books").click();
    await b("Go back").click();
    await expect(
      page.getByRole("dialog", { name: "Keep your tag changes?" }),
    ).toBeVisible();
    await b("Keep editing tags").click();
    await b("Select Gaming").click();
    await expect(b("Select Cinema")).toBeDisabled();
    await b("Save my interests").click();
    await expect(
      page.getByRole("button", { name: "Edit interest Books", exact: true }),
    ).toBeVisible();
    await b("View my full Vibe Peek").click();
    await scan("peek");
    await page.screenshot({ path: "qa/profile-vibe-peek.png" });
    await expect(b("Show my DNA categories")).toBeVisible();
    await b("Show my DNA categories").focus();
    await page.keyboard.press("Enter");
    await expect(b("Hide my DNA categories")).toBeVisible();
    await b("Back to my profile").click();
    await b("Explore and edit interest tags").click();
    await b("Select Gaming").click();
    await page.evaluate(() => {
      window.orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k.includes("profile-preview")) throw Error("test");
        return window.orig.call(this, k, v);
      };
    });
    await b("Save my interests").click();
    await expect(page.getByRole("alert")).toContainText(
      "Could not save your tags",
    );
    await expect(b("Select Gaming")).toHaveAttribute("aria-pressed", "false");
    await page.evaluate(() => (Storage.prototype.setItem = window.orig));
    await b("Save my interests").click();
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
    await b("View my full Vibe Peek").click();
    await expect(
      page.getByText("Books", { exact: true }).filter({ visible: true }),
    ).toBeVisible();
    await page.setViewportSize({ width: 320, height: 720 });
    await scan("narrow");
    await page.screenshot({ path: "qa/profile-peek-narrow.png" });
    await b("Back to my profile").click();
    await b("Check compatibility with a mutual friend").click();
    await expect(b("See incoming requests")).toBeVisible();
    expect(errors).toEqual([]);
    fs.writeFileSync(
      "qa/profileflow-verification.json",
      JSON.stringify(
        {
          passed: true,
          checks: [
            "hidden/single tap/double tap/long press/keyboard DNA",
            "tag save/reload/six cap/failure",
            "category sheet/Escape/focus",
            "unsaved guard",
            "peek identity",
            "compatibility navigation",
            "320px",
            "six axe scans",
          ],
          errors,
        },
        null,
        2,
      ),
    );
    console.log("Updated profile flow passed");
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
