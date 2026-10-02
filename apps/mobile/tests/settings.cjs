const { chromium, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const fs = require("fs");
const { spawn } = require("child_process");
const server = spawn(
  "python",
  ["-m", "http.server", "8096", "--directory", "dist", "--bind", "127.0.0.1"],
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
    const sw = (n) => page.getByRole("switch", { name: n, exact: true });
    const scan = async (n) => {
      const r = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      fs.writeFileSync(
        `qa/axe-settings-${n}.json`,
        JSON.stringify(r.violations, null, 2),
      );
      expect(r.violations).toEqual([]);
    };
    const snap = async (n) => {
      await scan(n);
      await page.mouse.move(1, 1);
      await page.screenshot({ path: `qa/settings-${n}.png` });
    };
    const open = async () => {
      await b("Profile settings").click();
      await b("Open all settings").click();
    };
    const home = async () => b("Settings home").click();
    await page.goto("http://127.0.0.1:8096");
    await page
      .getByRole("button", { name: "Explore existing UI", exact: true })
      .click();
    await open();
    await snap("home");
    await page.getByRole("textbox", { name: "Search settings" }).fill("xyzxyz");
    await expect(b("Show all settings")).toBeVisible();
    await b("Show all settings").click();
    await page
      .getByRole("textbox", { name: "Search settings" })
      .fill("privacy");
    await page.getByRole("textbox", { name: "Search settings" }).press("Enter");
    await b("Clear settings search").click();
    await b("Privacy").click();
    await snap("privacy");
    await b("Who can see my profile").click();
    await scan("audience");
    await b("Who can see my profile: Friends").click();
    await expect(b("Who can see my profile")).toContainText("Friends");
    await page.evaluate(() => {
      window.orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k.includes("settings-preview")) throw Error("test");
        return window.orig.call(this, k, v);
      };
    });
    await sw("Show my age").click();
    await expect(page.getByRole("alert")).toContainText(
      "Could not save settings",
    );
    await expect(sw("Show my age")).not.toBeChecked();
    await page.evaluate(() => (Storage.prototype.setItem = window.orig));
    await sw("Show my age").click();
    await expect(sw("Show my age")).toBeChecked();
    await b("Two-factor authentication").click();
    await scan("security");
    await expect(
      page
        .getByText(/It cannot be enabled in this prototype/)
        .filter({ visible: true }),
    ).toBeVisible();
    await home();
    await b("Notifications").click();
    await snap("notifications");
    await sw("Messages").click();
    await b("Quiet hours").click();
    await page
      .getByRole("textbox", { name: "Quiet hours start time" })
      .fill("25:99");
    await b("Save quiet hours").click();
    await expect(page.getByRole("alert")).toContainText("HH:MM");
    await page
      .getByRole("textbox", { name: "Quiet hours start time" })
      .fill("20:00");
    await sw("Enable quiet hours").click();
    await b("Go back").click();
    await expect(
      page.getByRole("dialog", { name: "Keep your changes?" }),
    ).toBeVisible();
    await b("Keep editing settings").click();
    await snap("quiet");
    await b("Save quiet hours").click();
    await expect(b("Quiet hours")).toContainText("20:00");
    await home();
    await b("Personality Lab").click();
    await snap("lab");
    await b("Strengths").click();
    await expect(
      page
        .getByText(/Add optional self-descriptions/)
        .filter({ visible: true }),
    ).toBeVisible();
    await home();
    await b("Retake Test").click();
    await snap("retake");
    await b("Start test again").click();
    await b("Keep current answers").click();
    await b("Start test again").click();
    await b("Archive and start retake").click();
    await b("Call them right away").click();
    await b("Lock it & next").click();
    await b("Go back").click();
    await b("Start test again").click();
    await b("Archive and start retake").click();
    await b("Go back").click();
    await expect(
      page.getByText(/Call them right away/).filter({ visible: true }),
    ).toBeVisible();
    await home();
    await b("Tribe Settings").click();
    await b("Settings for Travel & Trips").click();
    await snap("tribe");
    await sw("Tribe Announcements").click();
    await b("Who can join").click();
    await expect(
      page.getByText(/verified admin role/).filter({ visible: true }),
    ).toBeVisible();
    await home();
    await b("Safety & hidden words").click();
    await b("Block Riya Shah").click();
    await b("Confirm sample block").click();
    await snap("safety");
    await b("Safety Hidden words").click();
    await page
      .getByRole("textbox", { name: "Custom hidden word" })
      .fill("weekend");
    await b("Add hidden word").click();
    await expect(b("Remove hidden word weekend")).toBeVisible();
    await b("Browse Tribes").click();
    await b("Open Travel & Trips Tribe").click();
    await expect(
      page
        .getByText("Message hidden by your custom word filter.", {
          exact: true,
        })
        .filter({ visible: true }),
    ).toBeVisible();
    await b("Go back").click();
    await b("Go back").click();
    await home();
    await b("My profile").click();
    await b("Discover people").click();
    await expect(b("View Riya Shah's profile")).toHaveCount(0);
    await b("Go back").click();
    await open();
    await b("Safety & hidden words").click();
    await b("Unblock Riya Shah").click();
    await home();
    await b("Appearance & accessibility").click();
    await snap("appearance");
    await sw("Pause decorative motion").click();
    await expect(sw("Pause decorative motion")).toBeChecked();
    await b("Preview Largest text").click();
    await home();
    await b("Support").click();
    await snap("support");
    await b("Getting started").click();
    await scan("help");
    await b("Go back").click();
    await b("Report an issue or share feedback").click();
    await b("Save feedback draft").click();
    await expect(page.getByRole("alert")).toContainText("at least 10");
    await page
      .getByRole("textbox", { name: "Feedback details" })
      .fill("Please add more drawing stickers to the profile.");
    await b("Go back").click();
    await b("Keep editing settings").click();
    await b("Save feedback draft").click();
    await expect(
      page
        .getByText("Feedback draft saved on this device. Nothing was sent.", {
          exact: true,
        })
        .filter({ visible: true }),
    ).toBeVisible();
    await home();
    await b("Data & storage").click();
    await snap("data");
    await b("Export local preview data").click();
    const download = page.waitForEvent("download");
    await b("Download local data export").click();
    expect((await download).suggestedFilename()).toBe(
      "VibeCheck_Local_Preview_Data.json",
    );
    await home();
    await b("Danger Zone").click();
    await snap("danger");
    await b("Clear Search History").click();
    await b("Clear settings searches").click();
    await b("Hide Your Profile").click();
    await b("Save hidden-profile preference").click();
    await b("Delete Account").click();
    await expect(b("Delete account unavailable")).toBeDisabled();
    await home();
    await b("Logout").click();
    await snap("logout");
    await b("Cancel logout").click();
    await home();
    await b("Logout").click();
    await b("End preview session").click();
    await expect(b("Resume local preview")).toBeVisible();
    await b("Resume local preview").click();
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
    await b("Privacy").click();
    await expect(b("Who can see my profile")).toContainText("Only me");
    await expect(sw("Show my age")).toBeChecked();
    await home();
    await b("Notifications").click();
    await expect(sw("Messages")).not.toBeChecked();
    await expect(b("Quiet hours")).toContainText("20:00");
    await page.setViewportSize({ width: 320, height: 720 });
    await scan("narrow");
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= 320),
    ).toBe(true);
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => document.activeElement !== document.body),
    ).toBe(true);
    expect(errors).toEqual([]);
    fs.writeFileSync(
      "qa/settings-verification.json",
      JSON.stringify(
        {
          checks: [
            "Settings search and recent searches",
            "Privacy audience and storage retry",
            "Security detail does not fake enablement",
            "Notification preferences and validated quiet hours",
            "Unsaved settings guard",
            "DNA retake archives previous choices",
            "Per-Tribe preferences and admin boundary",
            "Local block hides discovery and prevents requests",
            "Custom words conceal peer messages",
            "Motion remains shared, text-size demonstration",
            "Feedback validation/draft confirmation",
            "Local data export download",
            "Sensitive confirmations and unavailable account deletion",
            "Logout preview closes and resumes without losing data",
            "Reload persistence, keyboard, 320px, reduced motion",
            "Accessibility scans on all principal pages",
          ],
          runtimeErrors: errors,
        },
        null,
        2,
      ),
    );
    console.log("Connected Settings checks passed");
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
