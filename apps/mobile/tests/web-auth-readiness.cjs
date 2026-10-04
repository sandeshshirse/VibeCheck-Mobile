const { chromium, expect } = require("@playwright/test");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const origin = "http://127.0.0.1:8098";
const server = spawn(process.execPath, ["scripts/serve-web.cjs"], {
  env: { ...process.env, PORT: "8098" },
  stdio: "ignore",
});
(async () => {
  let browser;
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
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const errors = [],
      requests = [],
      blockedConnectivityProbes = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await context.route("**/*", (route) => {
      const url = new URL(route.request().url());
      // Permit only local test resources and emulators, never real Google/Firebase.
      if (!["127.0.0.1", "localhost"].includes(url.hostname)) {
        if (
          url.hostname === "www.google.com" &&
          url.pathname === "/images/cleardot.gif" &&
          route.request().method() === "GET"
        )
          blockedConnectivityProbes.push("blocked SDK reachability probe");
        else requests.push(url.hostname);
        return route.abort();
      }
      return route.continue();
    });
    await page.goto(origin + "/student/profile/settings");
    const button = (name) => page.getByRole("button", { name, exact: true });
    await expect(
      page.getByLabel("Test account email", { exact: true }),
    ).toBeVisible();
    await expect(page.getByLabel("Profile tab", { exact: true })).toHaveCount(
      0,
    );
    await expect(button("Explore existing UI")).toHaveCount(0);
    await page.evaluate(() =>
      localStorage.setItem(
        "vibecheck.firebase.selected-college.v1:dna-demo-student",
        "dna-demo-campus",
      ),
    );
    await page
      .getByLabel("Test account email", { exact: true })
      .fill("dna-student@demo.vibecheck.test");
    await page
      .getByLabel("Test account password", { exact: true })
      .fill("SyntheticDNA-2026!");
    await button("Sign in to local emulator").click();
    await expect(page.getByLabel("Home tab", { exact: true })).toBeVisible({
      timeout: 60000,
    });
    await page.goto(origin + "/student/profile/settings");
    await expect(button("Logout")).toBeVisible({ timeout: 60000 });
    await page.reload();
    await expect(button("Logout")).toBeVisible({ timeout: 60000 });
    await page.route("**/127.0.0.1:8080/**", (route) => route.abort());
    await page.reload();
    const retry = page
      .getByRole("button", {
        name: /^Retry (profile loading|membership check|membership)$/,
      })
      .first();
    await expect(retry).toBeVisible({ timeout: 60000 });
    await expect(page.getByLabel("Profile tab", { exact: true })).toHaveCount(
      0,
    );
    await page.unroute("**/127.0.0.1:8080/**");
    await retry.click();
    await expect(page.getByLabel("Home tab", { exact: true })).toBeVisible({
      timeout: 60000,
    });
    await page.goto(origin + "/student/profile/settings");
    await expect(button("Logout")).toBeVisible({ timeout: 60000 });
    await button("Go back").click();
    await expect(button("Open profile menu")).toBeVisible();
    await page.getByLabel("Discover tab", { exact: true }).click();
    await page.goBack();
    await expect(button("Open profile menu")).toBeVisible();
    await button("Open profile menu").click();
    await button("Settings and privacy").click();
    await button("Logout").click();
    await button("Sign out").click();
    await expect(
      page.getByLabel("Test account email", { exact: true }),
    ).toBeVisible();
    await page.goBack();
    await expect(page.getByLabel("Profile tab", { exact: true })).toHaveCount(
      0,
    );
    await page.goto(origin + "/student/profile");
    await expect(
      page.getByLabel("Test account email", { exact: true }),
    ).toBeVisible();
    await expect(page.getByLabel("Profile tab", { exact: true })).toHaveCount(
      0,
    );
    expect(errors).toEqual([]);
    expect(requests).toEqual([]);
    fs.writeFileSync(
      "qa/web-auth-readiness-verification.json",
      JSON.stringify(
        {
          passed: true,
          project: "demo-vibecheck-local",
          blockedConnectivityProbes: blockedConnectivityProbes.length,
          scope:
            "browser/emulator only; existing synthetic fixtures; no backend fixture changes",
          checks: [
            "signed-out direct links/preview denied",
            "approved session direct Settings and refresh, owning-tab Back and tab browser Back",
            "offline reload fails closed and Retry recovers",
            "logout and browser history cannot reopen student tabs",
          ],
        },
        null,
        2,
      ),
    );
    console.log(
      "PASS local emulator web auth routing, direct link/refresh, Back and logout guards",
    );
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
