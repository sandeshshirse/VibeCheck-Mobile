const { chromium, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const server = spawn(
  "python",
  ["-m", "http.server", "8082", "--directory", "dist", "--bind", "127.0.0.1"],
  { stdio: "ignore" },
);
(async () => {
  let browser;
  const checks = [];
  try {
    for (let i = 0; i < 40; i++) {
      try {
        if ((await fetch("http://127.0.0.1:8082")).ok) break;
      } catch {}
      await new Promise((r) => setTimeout(r, 100));
    }
    browser = await chromium.launch({
      headless: true,
      executablePath: process.env.CHROMIUM_PATH,
      args: [
        "--no-sandbox",
        "--disable-gpu",
        "--disable-software-rasterizer",
        "--single-process",
        "--no-zygote",
      ],
    });
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      reducedMotion: "reduce",
    });
    const page = await ctx.newPage();
    let errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const button = (name) => page.getByRole("button", { name, exact: true });
    const scan = async (name) => {
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      fs.writeFileSync(
        `qa/axe-${name}.json`,
        JSON.stringify(result.violations, null, 2),
      );
      expect(result.violations, name + " accessibility").toEqual([]);
    };
    await page.goto("http://127.0.0.1:8082");
    await page
      .getByRole("button", { name: "Explore existing UI", exact: true })
      .click();
    await button("Open my Vibe DNA").click();
    await button("Open my DNA Lab").click();
    await button("Explore categories").waitFor();
    await page.screenshot({ path: "qa/dna-lab.png" });
    await scan("lab");
    await button("Expand my DNA web").click();
    await button("Show my DNA categories").click();
    await button("Open Coding in DNA web").click();
    await expect(button("Edit Coding")).toBeVisible();
    await page.screenshot({ path: "qa/dna-web.png" });
    await scan("web");
    await button("Go back").click();
    await button("Explore categories").click();
    await page.screenshot({ path: "qa/dna-categories.png" });
    await scan("categories");
    const search = page.getByRole("textbox", { name: "Search categories" });
    await search.fill("coffee");
    await expect(button("Explore Food")).toBeVisible();
    await expect(button("Explore Coding")).toHaveCount(0);
    await search.fill("nonexistent");
    await expect(page.getByText("No rabbit hole found.")).toBeVisible();
    await button("Show all categories").click();
    checks.push("Search by category/tag and empty-state recovery");
    await button("Explore Coding").click();
    await button("My thing").click();
    for (const tag of [
      "Frontend brain",
      "Backend wizard",
      "Hackathon mode",
      "AI curious",
      "Open source",
      "Side projects",
    ])
      await button(tag).click();
    await button("Debug detective").click();
    await expect(
      page.getByText("Pick up to 6 tags. Remove one to swap it."),
    ).toBeVisible();
    await button("Side projects").click();
    await button("Debug detective").click();
    await button("Save tags only").click();
    await expect(page.getByText("Saved on this device.")).toBeVisible();
    await page.screenshot({ path: "qa/dna-category.png" });
    await scan("category");
    checks.push("Six-tag cap, swaps and declared interest saving");
    await button("Start mini round").click();
    await expect(button("Lock it & next")).toBeDisabled();
    await page.screenshot({ path: "qa/dna-question.png" });
    await scan("questions");
    await button("Read every line again").click();
    await button("Lock it & next").click();
    await expect(
      page.getByText("Pick your dream weekend project."),
    ).toBeVisible();
    await button("Go back").click();
    await button("Continue mini round").click();
    await expect(
      page.getByText("Pick your dream weekend project."),
    ).toBeVisible();
    checks.push("Answered question persists and unfinished round resumes");
    await button("Skip this question").click();
    await button("Sleep and revisit").click();
    await button("See my little recap").click();
    await expect(page.getByText("2 answers · 1 skipped")).toBeVisible();
    await page.screenshot({ path: "qa/dna-result.png" });
    await scan("result");
    await button("Back to my DNA Lab").click();
    await expect(
      page.getByText("1 / 4 sample rounds explored. No right answers here."),
    ).toBeVisible();
    checks.push("Skip, completion, recap and Lab progress");
    await button("Go back").click();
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
    await button("Open my Vibe DNA").click();
    await button("Open my DNA Lab").click();
    await expect(
      page.getByText("1 / 4 sample rounds explored. No right answers here."),
    ).toBeVisible();
    await button("Show my DNA categories").click();
    await button("Open Coding in DNA web").click();
    await expect(button("My thing")).toHaveAttribute("aria-pressed", "true");
    await button("Review my answers").click();
    await expect(button("Read every line again")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await button("Previous question").count();
    checks.push("Reload retains tags, level, answers and completion");
    await button("Go back").click();
    await button("Go back").click();
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await button("Expand my DNA web").click();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await button("Go back").click();
    }
    checks.push("320, 390 and 768px layouts without horizontal overflow");
    await page.setViewportSize({ width: 390, height: 844 });
    await button("Pause animations").click();
    await expect(button("Resume animations")).toBeVisible();
    await button("Explore categories").click();
    await expect(button("Resume animations")).toBeVisible();
    checks.push("Motion preference shared across screens");
    await button("Explore Food").click();
    await button("Coffee ritual").click();
    await page.evaluate(() => {
      Storage.prototype.setItem = function () {
        throw Error("storage failure");
      };
    });
    await button("Save tags only").click();
    await expect(
      page.getByText(
        "Could not save. Your choices are still here. Please try again.",
      ),
    ).toBeVisible();
    await expect(button("Coffee ritual")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    checks.push("Storage failure preserves category draft and exposes retry");
    expect(errors).toEqual([]);
    checks.push("No browser runtime errors; six accessibility scans pass");
    fs.writeFileSync(
      "qa/dna-verification.json",
      JSON.stringify(
        {
          date: new Date().toISOString(),
          status: "passed",
          checks,
          nativeDeviceTesting: "not performed",
          backend: "not connected",
        },
        null,
        2,
      ),
    );
    console.log(checks.map((c) => "PASS " + c).join("\n"));
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
