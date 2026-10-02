const { chromium, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { spawn } = require("child_process");
const fs = require("fs");
const server = spawn(
  "python",
  ["-m", "http.server", "8099", "--directory", "dist", "--bind", "127.0.0.1"],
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
    const ctx = await browser.newContext({
        viewport: { width: 390, height: 1000 },
        reducedMotion: "reduce",
      }),
      page = await ctx.newPage(),
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const b = (n) => page.getByRole("button", { name: n, exact: true }),
      i = (n) => page.getByRole("textbox", { name: n, exact: true });
    const snap = async (n) => {
      await page.evaluate(() =>
        document.querySelectorAll("div").forEach((d) => {
          if (
            d.scrollHeight > d.clientHeight + 10 &&
            /auto|scroll/.test(getComputedStyle(d).overflowY)
          )
            d.scrollTop = 0;
        }),
      );
      await page.mouse.move(1, 1);
      await page.screenshot({ path: `qa/admin-${n}.png` });
      const r = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      fs.writeFileSync(
        `qa/axe-admin-${n}.json`,
        JSON.stringify(r.violations, null, 2),
      );
      expect(r.violations).toEqual([]);
    };
    await page.goto("http://127.0.0.1:8099");
    await b("Next").click();
    await b("Let’s go!").click();
    await b("Drop a meme and disappear.").click();
    await b("Next icebreaker").click();
    await b("My personality is still loading.").click();
    await b("Choose my role").click();
    await b("I’m a group creator").click();
    await snap("welcome");
    await b("Begin creator sign-in").click();
    await snap("signin");
    await b("Sign in with Google").click();
    await b("Continue with sample Google account").click();
    await snap("email");
    await b("Use sample college email").click();
    await b("Get verification code").click();
    await i("Six-digit verification code").fill("246810");
    await b("Verify sample code").click();
    await b("Continue to ID review").click();
    await expect(
      page.getByText("Enter your full name.", { exact: true }),
    ).toBeVisible();
    await b("Use fictional admin details").click();
    await snap("identity");
    await b("Continue to ID review").click();
    await snap("capture");
    await b("Review admin ID details").click();
    await expect(
      page.getByText("Add an ID photo or use the fictional sample."),
    ).toBeVisible();
    await b("Use fictional admin ID").click();
    await b("Review admin ID details").click();
    await snap("confirm");
    await page
      .getByRole("switch", { name: "Confirm permission to review admin ID" })
      .click();
    await b("Confirm admin identity").click();
    await b("Save group & continue").click();
    await expect(
      page.getByText("Enter a name, unique-style handle", { exact: false }),
    ).toBeVisible();
    await b("Use sample community").click();
    await snap("group");
    await b("Save group & continue").click();
    await snap("branding");
    // public logo actually selected; data URI persists, private identity does not
    const chooser = page.waitForEvent("filechooser");
    await b("Change community logo").click();
    const fc = await chooser;
    await fc.setFiles({
      name: "logo.png",
      mimeType: "image/png",
      buffer: fs.readFileSync("qa/demo-community-logo.png"),
    });
    await expect(
      page.getByRole("img", { name: "Draft community logo" }),
    ).toBeVisible();
    await i("Primary Color").fill("#7152A3");
    await b("Save & preview branding").click();
    await snap("brand-preview");
    await b("Continue to access settings").click();
    await page
      .getByRole("switch", { name: "Create Polls", exact: true })
      .click();
    await snap("access");
    await b("Complete setup").click();
    await snap("ready");
    await b("Open admin portal").click();
    await snap("dashboard");
    const persisted = await page.evaluate(() =>
      JSON.stringify(
        Object.fromEntries(
          Object.entries(localStorage).filter(([k]) =>
            k.startsWith("vibecheck"),
          ),
        ),
      ),
    );
    expect(persisted).not.toContain("9876543210");
    expect(persisted).not.toContain("ICEM/ADM/2024/12345");
    expect(persisted).not.toContain("Rahul Sharma");
    fs.writeFileSync(
      "qa/vp-seed.json",
      JSON.stringify(
        await page.evaluate(() =>
          Object.fromEntries(
            Object.entries(localStorage).filter(([k]) =>
              k.startsWith("vibecheck"),
            ),
          ),
        ),
        null,
        2,
      ),
    );
    await page.reload();
    await expect(b("Review join requests")).toBeVisible();
    expect(errors).toEqual([]);
    fs.writeFileSync(
      "qa/admin-verification.json",
      JSON.stringify(
        {
          checks: [
            "Creator onboarding",
            "Authentication/email preview",
            "Private identity session-only",
            "Actual public logo upload",
            "Initial delegated permissions",
            "Connected VP dashboard",
            "Reload",
            "WCAG scans",
          ],
          runtimeErrors: errors,
        },
        null,
        2,
      ),
    );
    console.log("Admin onboarding checks passed");
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})();
