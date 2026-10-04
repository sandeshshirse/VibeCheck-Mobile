const { chromium, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const fs = require("node:fs");
const { spawn } = require("node:child_process");
const content = require("../src/features/dna/data/catalogue.v1.json");
const server = spawn(
  "python",
  ["-m", "http.server", "8096", "--directory", "dist", "--bind", "127.0.0.1"],
  { stdio: "ignore" },
);
const checks = [];
(async () => {
  let browser;
  try {
    for (let i = 0; i < 50; i++) {
      try {
        if ((await fetch("http://127.0.0.1:8096")).ok) break;
      } catch {}
      await new Promise((r) => setTimeout(r, 100));
    }
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH,
      headless: true,
      args: ["--no-sandbox", "--disable-gpu"],
    });
    const context = await browser.newContext({
      viewport: { width: 390, height: 920 },
      reducedMotion: "reduce",
    });
    const page = await context.newPage(),
      errors = [],
      writes = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("request", (r) => {
      if (/firestore|cloudfunctions|:5001\//i.test(r.url()))
        writes.push(r.url());
    });
    const button = (name) => page.getByRole("button", { name, exact: true });
    const heading = (name) => page.getByRole("heading", { name, exact: true });
    const scan = async (name) => {
      const report = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      expect(report.violations).toEqual([]);
      checks.push(`axe:${name}`);
    };
    await page.goto("http://127.0.0.1:8096");
    await button("Explore existing UI").click();
    await expect(page.getByLabel("Profile tab", { exact: true })).toBeVisible();
    await page.getByLabel("Profile tab", { exact: true }).click();
    await expect(button("Open Inner World in DNA web")).toHaveCount(0);
    await expect(
      page.getByText(
        "No highlights chosen. Pick up to four; answers are never added automatically.",
        { exact: true },
      ),
    ).toBeVisible();
    await scan("profile");
    await button("Open my Vibe DNA").click();
    await button("Show my DNA categories").click();
    await button("Open Inner World in DNA web").click();
    await heading("YOUR VIBE. YOUR CHOICE.").waitFor();
    await expect(button("Explore Future Self & Dreams")).toBeVisible();
    await expect(button("Explore Music & Concerts")).toHaveCount(0);
    await button("All categories").click();
    await page
      .getByLabel("Search DNA categories", { exact: true })
      .fill("no-such-category");
    await expect(
      page.getByText(
        "No categories match. Clear your search or choose another group.",
        { exact: true },
      ),
    ).toBeVisible();
    await button("Clear search dna categories").click();
    await expect(
      page.getByLabel("Search DNA categories", { exact: true }),
    ).toBeFocused();
    await button("Explore Future Self & Dreams").click();
    await expect(page.getByLabel("Profile tab", { exact: true })).toBeVisible();
    await button("Explore this category").click();
    await expect(
      page.getByLabel("Profile tab", { exact: true }),
    ).not.toBeVisible();
    const future = content.categories.find((c) => c.id === "future");
    for (const option of future.questions[0].options.slice(0, 6))
      await button(option.label).click();
    await button("Next prompt").click();
    await expect(page.getByRole("alert")).toContainText("exactly seven");
    await scan("future-validation");
    await button(future.questions[0].options[6].label).click();
    await button("Next prompt").click();
    await expect(
      page.getByText("Prompt 2 of 10 · optional", { exact: true }),
    ).toBeVisible();
    await button("Previous prompt").click();
    for (const option of future.questions[0].options.slice(0, 7))
      await expect(button(option.label)).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    await button("Skip this prompt").click();
    await button("Go back").click();
    await expect(
      page.getByText("0 answered · 1 skipped", { exact: true }),
    ).toBeVisible();
    await button("Resume this category").click();
    await expect(
      page.getByText("Prompt 2 of 10 · optional", { exact: true }),
    ).toBeVisible();
    await button("Go back").click();
    await button("Go back").click();
    await button("Explore Tech, Building & Innovation").click();
    await button("Open prompt 2").click();
    await expect(
      page.getByLabel("Search named options", { exact: true }),
    ).toBeVisible();
    const pool = content.option_pools.tech_creators;
    const picked = pool.entries[0];
    await page
      .getByLabel("Search named options", { exact: true })
      .fill(picked.aliases?.[0] || picked.label);
    await button(picked.label).focus();
    await page.keyboard.press("Enter");
    await expect(button(picked.label)).toHaveAttribute("aria-pressed", "true");
    await button("None").click();
    await expect(button(picked.label)).toHaveAttribute("aria-pressed", "false");
    await expect(button("None")).toHaveAttribute("aria-pressed", "true");
    await button("Prefer not to say").click();
    await expect(button("None")).toHaveAttribute("aria-pressed", "false");
    await button("Other").click();
    await page
      .getByLabel("Other preference", { exact: true })
      .fill("Synthetic private creator preference");
    await page
      .getByLabel("Search named options", { exact: true })
      .fill("no-such-name");
    await expect(
      page.getByText(
        "No named options match. Clear search, choose Other, or skip.",
        { exact: true },
      ),
    ).toBeVisible();
    await scan("named-other");
    await button("Clear search named options").click();
    await expect(
      page.getByLabel("Search named options", { exact: true }),
    ).toBeFocused();
    await button("Next prompt").click();
    await button("Go back").click();
    await expect(
      page.getByText("1 answered · 0 skipped", { exact: true }),
    ).toBeVisible();
    await button("Go back").click();
    await button("Explore Love & Romance").click();
    await button("Open prompt 12").click();
    const text = page.getByLabel("Your written response", { exact: true });
    await text.fill("a".repeat(401));
    await button("Next prompt").click();
    await expect(page.getByRole("alert")).toContainText("400 characters");
    await text.fill(
      "Synthetic private text <script>plain text, never HTML</script>",
    );
    await button("Next prompt").click();
    await button("Previous prompt").click();
    await expect(text).toHaveValue(
      "Synthetic private text <script>plain text, never HTML</script>",
    );
    await context.setOffline(true); // Stage A drafts require no remote service.
    await button("Skip this prompt").click();
    await context.setOffline(false);
    await button("Go back").click();
    await button("Go back").click();
    await button("Go back").click();
    await button("Go back").click();
    await expect(button("Choose DNA highlights")).toBeVisible();
    await expect(
      page.getByText("Synthetic private creator preference", { exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByText(
        "Synthetic private text <script>plain text, never HTML</script>",
        { exact: true },
      ),
    ).toHaveCount(0);
    await button("Choose DNA highlights").click();
    const tags = content.categories[0].suggested_interest_tags;
    for (const tag of tags.slice(0, 4))
      await button(`Choose ${tag.label}`).click();
    await button(`Choose ${tags[4].label}`).click();
    await expect(page.getByRole("alert")).toContainText("at most four");
    await button("Keep session highlights").click();
    for (const tag of tags.slice(0, 4))
      await expect(page.getByText(tag.label, { exact: true })).toBeVisible();
    await expect(page.getByText(tags[4].label, { exact: true })).toHaveCount(0);
    await page.setViewportSize({ width: 320, height: 850 });
    await scan("narrow-profile");
    await page.screenshot({
      path: "qa/dna-catalogue-profile.png",
      fullPage: true,
    });
    await button("Open my Vibe DNA").click();
    await button("Open my DNA Lab").click();
    await page
      .getByLabel("Search DNA categories", { exact: true })
      .fill("Style");
    await button("Explore Style & Self-Expression").click();
    await button("Open prompt 8").click();
    await scan("narrow-written");
    await page.screenshot({
      path: "qa/dna-catalogue-question.png",
      fullPage: true,
    });
    await page.reload();
    // Existing preview navigation may restore the student shell after reload.
    await expect(
      button("Explore existing UI").or(
        page.getByLabel("Profile tab", { exact: true }),
      ),
    ).toBeVisible();
    if (await button("Explore existing UI").isVisible())
      await button("Explore existing UI").click();
    await page.getByLabel("Profile tab", { exact: true }).click();
    await expect(
      page.getByText(
        "No highlights chosen. Pick up to four; answers are never added automatically.",
        { exact: true },
      ),
    ).toBeVisible();
    expect(
      await page.evaluate(() =>
        Object.entries(localStorage).some(
          ([k, v]) =>
            /catalogue/.test(k) ||
            /Synthetic private creator preference|Synthetic private text/.test(
              v,
            ),
        ),
      ),
    ).toBe(false);
    expect(writes).toEqual([]);
    expect(errors).toEqual([]);
    checks.push(
      "profile/web navigation, exact-seven/error/retry, skip/resume/back, searchable names/exclusive/Other, written length, session-only offline/reload, explicit four highlights, no raw profile answers or remote writes",
    );
    fs.writeFileSync(
      "qa/dna-catalogue-verification.json",
      JSON.stringify(
        {
          scope:
            "Stage A browser preview, not backend/private persistence or native verification",
          passed: true,
          checks,
        },
        null,
        2,
      ),
    );
    console.log("Stage A catalogue browser checks passed:", checks);
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server.kill();
  }
})();
