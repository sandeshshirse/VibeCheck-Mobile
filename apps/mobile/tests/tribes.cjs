const { chromium, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const fs = require("fs");
const { spawn } = require("child_process");
const server = spawn(
  process.execPath,
  ["scripts/serve-web.cjs"],
  { env: { ...process.env, PORT: "8088", HOST: "127.0.0.1" }, stdio: "ignore" },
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
    const tab = (n) => page.getByRole("tab", { name: n, exact: true });
    const openPreviewTribes = async () => {
      // The preview may start at the splash, welcome screen, or a persisted
      // student shell. Follow only visible controls; never force a route.
      const skip = b("Skip splash animation");
      if (await skip.isVisible().catch(() => false)) await skip.click();
      const explore = b("Explore existing UI");
      if (await explore.isVisible().catch(() => false)) {
        await expect(explore).toBeEnabled({ timeout: 15000 });
        await explore.click();
        try {
        await expect(tab("Profile tab")).toBeVisible({ timeout: 15000 });
        await expect(page.getByRole("heading", { name: "CAMPUS FEED", exact: true })).toBeVisible({ timeout: 15000 });
        } catch (cause) {
          console.error("Preview entry did not reach student shell", {
            url: page.url(),
            text: (await page.locator("body").innerText()).slice(0, 1200),
            errors,
          });
          throw cause;
        }
      }
      await expect(tab("Tribes tab")).toBeVisible();
      await tab("Tribes tab").click();
      await expect(page.getByRole("textbox", { name: "Search Tribes" })).toBeVisible();
    };
    const scan = async (name) => {
      const r = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      fs.writeFileSync(
        `qa/axe-tribes-${name}.json`,
        JSON.stringify(r.violations, null, 2),
      );
      expect(r.violations).toEqual([]);
    };
    await page.goto("http://127.0.0.1:8088");
    // Let the preview auth provider finish its initial no-account resolution
    // before the welcome action can reset the root navigator.
    await page.waitForTimeout(1000);
    await openPreviewTribes();
    await expect(
      page.getByRole("button", { name: /^Open .* Tribe$/ }),
    ).toHaveCount(6);
    await scan("hub");
    await page.mouse.move(1, 1);
    await page.screenshot({ path: "qa/tribes-hub.png" });
    await page.getByRole("textbox", { name: "Search Tribes" }).fill("nonsense");
    await expect(b("Reset Tribe filters")).toBeVisible();
    await b("Clear Tribe search").click();
    await expect(
      page.getByRole("textbox", { name: "Search Tribes" }),
    ).toBeFocused();
    await b("Tribes with my plans").click();
    await expect(b("Reset Tribe filters")).toBeVisible();
    await b("Reset Tribe filters").click();
    await b("Open Travel & Trips Tribe").click();
    await scan("room");
    await page.mouse.move(1, 1);
    await page.screenshot({ path: "qa/tribes-room.png" });
    await expect(b("Post local message")).toBeDisabled();
    const message = page.getByRole("textbox", { name: "Message the Tribe" });
    await message.fill("A weekend walk sounds good.");
    await b("Post local message").click();
    await expect(
      page.getByRole("main").getByText("A weekend walk sounds good.", { exact: true }),
    ).toBeVisible();
    await expect(message).toHaveValue("");
    await message.fill("draft survives navigation");
    await b("Tribe plans").click();
    await page.screenshot({ path: "qa/tribes-plans.png" });
    await b("Create a plan").click();
    await b("Create local plan").click();
    await expect(
      page.getByRole("textbox", { name: "Plan title", exact: true }),
    ).toBeFocused();
    await page
      .getByRole("textbox", { name: "Plan title", exact: true })
      .fill("Sunset campus walk");
    await b("Go back").click();
    await b("Create a plan").click();
    await expect(
      page.getByRole("textbox", { name: "Plan title", exact: true }),
    ).toHaveValue("Sunset campus walk");
    await page
      .getByRole("textbox", { name: "When", exact: true })
      .fill("Saturday, 5 PM");
    await page
      .getByRole("textbox", { name: "Meeting place", exact: true })
      .fill("Campus gate");
    await page
      .getByRole("textbox", { name: "Details (optional)", exact: true })
      .fill("A short walk and a snack stop.");
    await scan("create");
    await page.screenshot({ path: "qa/tribes-create.png" });
    await page.evaluate(() => {
      window.orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k.includes("tribes-demo")) throw Error("test");
        return window.orig.call(this, k, v);
      };
    });
    await b("Create local plan").click();
    await expect(page.getByRole("alert")).toContainText(
      "Could not save this plan",
    );
    await expect(
      page.getByRole("textbox", { name: "Plan title", exact: true }),
    ).toHaveValue("Sunset campus walk");
    await page.evaluate(() => (Storage.prototype.setItem = window.orig));
    await b("Create local plan").click();
    await expect(
      page.getByRole("main").getByText("Sunset campus walk", { exact: true }),
    ).toBeVisible();
    await scan("detail");
    await page.screenshot({ path: "qa/tribes-detail.png" });
    await b("Leave local plan").click();
    await expect(b("Join local plan")).toBeVisible();
    await b("Join local plan").focus();
    await page.keyboard.press("Enter");
    await expect(b("Leave local plan")).toBeVisible();
    await b("Open this Tribe room").click();
    await b("Tribe conversation").click();
    await expect(message).toHaveValue("draft survives navigation");
    await page.evaluate(() => {
      window.orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k.includes("tribes-demo")) throw Error("test");
        return window.orig.call(this, k, v);
      };
    });
    await b("Post local message").click();
    await expect(page.getByRole("alert")).toContainText(
      "Could not save this message",
    );
    await expect(message).toHaveValue("draft survives navigation");
    await page.evaluate(() => (Storage.prototype.setItem = window.orig));
    await b("Post local message").click();
    await page.reload({ waitUntil: "domcontentloaded" });
    await openPreviewTribes();
    await b("Open Travel & Trips Tribe").click();
    await expect(
      page.getByText("draft survives navigation", { exact: true }),
    ).toBeVisible();
    await b("Tribe plans").click();
    await b("View plan: Sunset campus walk").click();
    await expect(b("Leave local plan")).toBeVisible();
    await page.setViewportSize({ width: 320, height: 720 });
    await scan("narrow");
    await page.screenshot({ path: "qa/tribes-narrow.png" });
    await b("Open this Tribe room").click();
    await b("Go back").click();
    await b("Open Campus Gossip Tribe").click();
    await expect(
      page.getByText(
        "Keep it kind. No private details or rumours targeting a person.",
        { exact: true },
      ),
    ).toBeVisible();
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await b("Go back").click();
    await b("Pause animations").click();
    await expect(b("Resume animations")).toBeVisible();
    await b("Resume animations").click();
    await page.waitForTimeout(600);
    await page.setViewportSize({ width: 390, height: 1000 });
    await page.screenshot({ path: "qa/tribes-motion.png" });
    expect(errors).toEqual([]);
    fs.writeFileSync(
      "qa/tribes-verification.json",
      JSON.stringify(
        {
          passed: true,
          checks: [
            "six topic rooms",
            "search/clear/no-results",
            "message post/persistence/retry",
            "draft navigation",
            "plan validation/persistence/retry",
            "join/leave/keyboard",
            "320px",
            "reduced motion/manual pause",
            "five axe scans",
          ],
          errors,
        },
        null,
        2,
      ),
    );
    console.log("Tribes UI checks passed");
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
