const { chromium, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const server = spawn(process.execPath, ["scripts/serve-web.cjs"], {
  env: { ...process.env, PORT: "8098" },
  stdio: "ignore",
});
const origin = "http://127.0.0.1:8098";
const checks = [];
(async () => {
  let browser, page;
  try {
    for (let i = 0; i < 60; i++) {
      try {
        if ((await fetch(origin)).ok) break;
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH,
      headless: true,
    });
    const context = await browser.newContext({
      viewport: { width: 320, height: 640 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    page = await context.newPage();
    const errors = [],
      remote = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("request", (request) => {
      if (
        /firestore|identitytoolkit|cloudfunctions|:5001\//i.test(request.url())
      )
        remote.push(request.url());
    });
    const button = (name) => page.getByRole("button", { name, exact: true });
    const fit = async () => {
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth,
        ),
      ).toBe(true);
      const tabs = page.getByLabel("Home tab", { exact: true });
      if (await tabs.count()) {
        const box = await tabs.boundingBox();
        expect(box.y + box.height).toBeLessThanOrEqual(
          (await page.viewportSize()).height + 1,
        );
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
    };
    await page.goto(origin);
    await expect(
      page.getByLabel("Test account email", { exact: true }),
    ).toHaveCount(0);
    await button("Explore existing UI").click();
    for (const name of ["Home", "Discover", "Tribes", "Chats", "Profile"]) {
      await page.getByLabel(`${name} tab`, { exact: true }).click();
      await expect(page).toHaveURL(
        new RegExp(`/student/${name.toLowerCase()}$`),
      );
      await fit();
    }
    await button("Open profile menu").click();
    await expect(page.getByRole("dialog").last()).toBeVisible();
    await button("Settings and privacy").click();
    await expect(page).toHaveURL(/\/student\/profile\/settings$/);
    await page.goBack();
    await expect(button("Open profile menu")).toBeVisible();
    await page.goForward();
    await expect(page).toHaveURL(/\/settings$/);
    await page.reload();
    await expect(button("Go back")).toBeEnabled();
    await button("Go back").click();
    await expect(button("Open profile menu")).toBeVisible();
    checks.push(
      "five tabs, narrow layout, touch target, menu routing, browser Back/Forward, detail refresh and Back",
    );
    await button("Edit profile").click();
    await expect(page.getByRole("dialog").last()).toBeVisible();
    const input = page.getByRole("textbox").first();
    await input.fill("");
    await button("Save my profile").click();
    await expect(
      page.getByText("Add a name so your people know what to call you.", {
        exact: true,
      }),
    ).toBeVisible();
    await input.fill("Synthetic browser student");
    await expect(input).toHaveValue("Synthetic browser student");
    expect(
      await input.evaluate((node) =>
        parseFloat(getComputedStyle(node).fontSize),
      ),
    ).toBeGreaterThanOrEqual(16);
    await page.setViewportSize({ width: 320, height: 380 });
    await page
      .getByRole("button", { name: "Save my profile", exact: true })
      .scrollIntoViewIfNeeded();
    await expect(button("Save my profile")).toBeInViewport();
    await button("Close panel").click();
    await page.setViewportSize({ width: 320, height: 640 });
    checks.push(
      "form input, readable input size, short viewport scrolling and reachable save; not a real OS keyboard test",
    );
    await page.goto(origin + "/student/profile/category?id=future");
    await expect(
      page.getByRole("heading", { name: "FUTURE SELF & DREAMS", exact: true }),
    ).toBeVisible();
    await button("Explore this category").click();
    await expect(page.getByLabel("Home tab", { exact: true })).toBeHidden();
    await expect(page).toHaveURL(/\/questions\?id=future/);
    await page.reload();
    await expect(button("Skip this prompt")).toBeVisible();
    await button("Go back").click();
    await expect(page.getByLabel("Profile tab", { exact: true })).toBeVisible();
    checks.push(
      "direct DNA link, safe ID query, active prompt hides tabs, refresh, owning-tab Back",
    );
    await page.goto(origin + "/entry-id");
    await button("Take ID photo").click();
    await expect(
      page.getByText(/Use Choose ID image in this browser/),
    ).toBeVisible();
    const select = async (file) => {
      const chooser = page.waitForEvent("filechooser");
      await button("Choose ID image").click();
      await (await chooser).setFiles(file);
    };
    await select({
      name: "synthetic.heic",
      mimeType: "image/heic",
      buffer: Buffer.from("synthetic"),
    });
    await expect(
      page.getByText(/Convert HEIC or other formats first/),
    ).toBeVisible();
    await select({
      name: "synthetic.png",
      mimeType: "image/png",
      buffer: Buffer.from("not an image"),
    });
    await expect(
      page.getByText(/This image cannot be previewed/),
    ).toBeVisible();
    await select({
      name: "synthetic.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII=",
        "base64",
      ),
    });
    await expect(button("Remove ID image")).toBeVisible();
    await button("Remove ID image").click();
    const chooser = page.waitForEvent("filechooser");
    await button("Choose ID image").click();
    await chooser;
    await page.locator('[data-testid="file-input"]').dispatchEvent("cancel");
    await expect(button("Choose ID image")).toBeEnabled();
    await expect(page.locator('[data-testid="file-input"]')).toHaveCount(0);
    checks.push(
      "browser image choice, unsupported HEIC, corrupt image, synthetic PNG, removal/cancellation; no upload",
    );
    await page.goto(origin + "/student/profile");
    const axe = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
      .analyze();
    expect(axe.violations).toEqual([]);
    await page.setViewportSize({ width: 390, height: 844 });
    await fit();
    await page.screenshot({
      path: "qa/web-readiness-profile.png",
      fullPage: true,
    });
    expect((await fetch(origin + "/missing.js")).status).toBe(404);
    expect(errors).toEqual([]);
    expect(remote).toEqual([]);
    checks.push(
      "Axe, no page errors, no Firebase requests in preview, SPA fallback and missing asset 404",
    );
    fs.writeFileSync(
      "qa/web-readiness-verification.json",
      JSON.stringify(
        {
          passed: true,
          mode: "preview",
          scope: "installed Chromium touch emulation, not a phone",
          checks,
        },
        null,
        2,
      ),
    );
    console.log(checks.map((check) => "PASS " + check).join("\n"));
  } catch (error) {
    if (page) {
      console.error((await page.locator("body").innerText()).slice(0, 3000));
      await page.screenshot({ path: "qa/web-readiness-failure.png" });
    }
    throw error;
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
