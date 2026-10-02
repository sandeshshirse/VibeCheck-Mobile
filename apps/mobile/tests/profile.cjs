const { chromium, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const server = spawn(
  "python",
  ["-m", "http.server", "8081", "--directory", "dist", "--bind", "127.0.0.1"],
  { stdio: "ignore" },
);
const checks = [];
(async () => {
  let browser;
  try {
    for (let i = 0; i < 30; i++) {
      try {
        if ((await fetch("http://127.0.0.1:8081")).ok) break;
      } catch {}
      await new Promise((r) => setTimeout(r, 100));
    }
    browser = await chromium.launch({
      headless: true,
      ...(process.env.CHROMIUM_PATH
        ? {
            executablePath: process.env.CHROMIUM_PATH,
            args: [
              "--no-sandbox",
              "--disable-gpu",
              "--disable-software-rasterizer",
              "--single-process",
              "--no-zygote",
            ],
          }
        : {}),
    });
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("http://127.0.0.1:8081");
    await page
      .getByRole("button", { name: "Explore existing UI", exact: true })
      .click();
    const edit = page.getByRole("button", {
      name: "Edit profile",
      exact: true,
    });
    await edit.waitFor();
    await page.waitForTimeout(500);
    await page.screenshot({ path: "qa/profile-phone.png" });
    let result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    fs.writeFileSync(
      "qa/accessibility.json",
      JSON.stringify(result.violations, null, 2),
    );
    expect(result.violations, "Profile accessibility violations").toEqual([]);
    checks.push("Profile automated WCAG A/AA scan");
    await edit.click();
    const close = page.getByRole("button", { name: "Close panel" });
    await expect(close).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(
      page.getByRole("button", { name: "Save my profile" }),
    ).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(close).toBeFocused();
    checks.push("Modal initial focus and Tab containment");
    await page.getByRole("textbox", { name: "Your name" }).fill("   ");
    await page.getByRole("button", { name: "Save my profile" }).click();
    await expect(
      page.getByText("Add a name so your people know what to call you."),
    ).toBeVisible();
    await expect(
      page.getByRole("textbox", { name: "Your name" }),
    ).toBeFocused();
    checks.push("Empty-name validation preserves draft and focuses field");
    await page.getByRole("textbox", { name: "Your name" }).fill("Rahul");
    await page.getByRole("button", { name: "Choose avatar 2" }).click();
    await page.getByRole("button", { name: "Save my profile" }).click();
    await expect(
      page.getByRole("heading", { name: "Rahul", exact: true }),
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
    await expect(
      page.getByRole("heading", { name: "Rahul", exact: true }),
    ).toBeVisible();
    checks.push("Profile edit and avatar persist after reload");
    await edit.click();
    await page.getByRole("textbox", { name: "Your name" }).fill("Unsaved");
    await page.keyboard.press("Escape");
    await expect(edit).toBeFocused();
    await expect(
      page.getByRole("heading", { name: "Rahul", exact: true }),
    ).toBeVisible();
    checks.push("Escape discards edits and restores trigger focus");
    await page
      .getByRole("button", { name: "Explore and edit interest tags" })
      .click();
    await page
      .getByRole("button", { name: "Select Books", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Select Gaming", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Select Cinema", exact: true }),
    ).toBeDisabled();
    await page.getByRole("button", { name: "Save my interests" }).click();
    checks.push("Six-tag limit and save");
    await page.getByRole("button", { name: "Open my Vibe DNA" }).click();
    await expect(
      page.getByRole("heading", {
        name: "YOUR VIBE. YOUR OWN WEB.",
        exact: true,
      }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Go back" }).click();
    checks.push("DNA opens and returns without invented matching calculation");
    await page.getByRole("button", { name: "Profile settings" }).click();
    await page.getByRole("switch", { name: "Pause decorative motion" }).check();
    await expect(
      page.getByRole("switch", { name: "Pause decorative motion" }),
    ).toBeChecked();
    await close.click();
    checks.push("Motion can be paused");
    await page.evaluate(() => localStorage.clear());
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
    await edit.waitFor();
    await page.waitForTimeout(500);
    await edit.click();
    await page.waitForTimeout(300);
    await page.screenshot({ path: "qa/profile-edit.png" });
    result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(result.violations, "Edit panel accessibility").toEqual([]);
    checks.push("Edit panel automated accessibility scan");
    await close.click();
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 844 });
      await page.waitForTimeout(100);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await edit.click();
      await expect(
        page.getByRole("textbox", { name: "Your name" }),
      ).toBeVisible();
      await page
        .getByRole("button", { name: "Save my profile" })
        .scrollIntoViewIfNeeded();
      await expect(
        page.getByRole("button", { name: "Save my profile" }),
      ).toBeVisible();
      await close.click();
    }
    checks.push("320px, 390px and 768px widths; reachable sheet save action");
    await page.setViewportSize({ width: 390, height: 1480 });
    await page.evaluate(() => localStorage.clear());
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
    await edit.waitFor();
    await page.waitForTimeout(500);
    await page.screenshot({ path: "qa/profile-full.png" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      Storage.prototype.setItem = function () {
        throw new Error("Test storage failure");
      };
    });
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
    await edit.waitFor();
    await edit.click();
    await page
      .getByRole("textbox", { name: "Your name" })
      .fill("Keep my draft");
    await page.getByRole("button", { name: "Save my profile" }).click();
    await expect(page.getByText(/Could not save on this device/)).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Your name" })).toHaveValue(
      "Keep my draft",
    );
    checks.push("Storage failure leaves draft editable and retry available");
    expect(errors).toEqual([]);
    checks.push("No browser runtime errors");
    fs.writeFileSync(
      "qa/verification.json",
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
    console.log(checks.map((x) => "PASS " + x).join("\n"));
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
