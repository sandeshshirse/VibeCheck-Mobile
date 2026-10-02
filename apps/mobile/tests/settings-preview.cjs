const { chromium } = require("@playwright/test");
const { spawn } = require("child_process");
const fs = require("fs");
const server = spawn(
  "python",
  ["-m", "http.server", "8097", "--directory", "dist", "--bind", "127.0.0.1"],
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
      reducedMotion: "no-preference",
    });
    const page = await context.newPage();
    const b = (n) => page.getByRole("button", { name: n, exact: true });
    await page.goto("http://127.0.0.1:8097");
    await page
      .getByRole("button", { name: "Explore existing UI", exact: true })
      .click();
    await b("Profile settings").click();
    await b("Open all settings").click();
    fs.mkdirSync("qa/settings-frames", { recursive: true });
    for (let i = 0; i < 200; i++) {
      const start = Date.now();
      if (i === 22) await b("Privacy").click();
      if (i === 36) await b("Who can see my profile").click();
      if (i === 48) await b("Who can see my profile: Friends").click();
      if (i === 61) {
        await b("Settings home").click();
        await b("Notifications").click();
      }
      if (i === 78) {
        await b("Quiet hours").click();
      }
      if (i === 93) {
        await b("Settings home").click();
        await b("Personality Lab").click();
      }
      if (i === 109) {
        await b("Settings home").click();
        await b("Retake Test").click();
      }
      if (i === 125) {
        await b("Settings home").click();
        await b("Tribe Settings").click();
        await b("Settings for Coding & Tech").click();
      }
      if (i === 143) {
        await b("Settings home").click();
        await b("Support").click();
      }
      if (i === 161) {
        await b("Settings home").click();
        await b("Danger Zone").click();
      }
      if (i === 181) {
        await b("Settings home").click();
        await b("Logout").click();
      }
      await page.mouse.move(1, 1);
      await page.screenshot({
        path: `qa/settings-frames/${String(i).padStart(4, "0")}.png`,
      });
      const delay = 100 - (Date.now() - start);
      if (delay > 0) await page.waitForTimeout(delay);
    }
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
