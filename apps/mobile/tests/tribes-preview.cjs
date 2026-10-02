const { chromium } = require("@playwright/test");
const { spawn } = require("child_process");
const fs = require("fs");
const server = spawn(
  "python",
  ["-m", "http.server", "8089", "--directory", "dist", "--bind", "127.0.0.1"],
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
      viewport: { width: 390, height: 844 },
      reducedMotion: "no-preference",
    });
    const page = await context.newPage();
    const b = (n) => page.getByRole("button", { name: n, exact: true });
    await page.goto("http://127.0.0.1:8089");
    await page
      .getByRole("button", { name: "Explore existing UI", exact: true })
      .click();
    await b("Browse Tribes").click();
    await page.mouse.move(1, 1);
    fs.mkdirSync("qa/tribes-frames", { recursive: true });
    for (let i = 0; i < 100; i++) {
      const started = Date.now();
      if (i === 23) {
        await b("Open Travel & Trips Tribe").click();
        await page.mouse.move(1, 1);
      }
      if (i === 42) {
        await page.getByText("Count me in.", { exact: true }).count();
        await page
          .getByText("Yes! Somewhere reachable by public transport?", {
            exact: true,
          })
          .scrollIntoViewIfNeeded();
        await page.screenshot({ path: "qa/tribes-conversation.png" });
      }
      if (i === 57) {
        await b("Tribe plans").click();
        await page.mouse.move(1, 1);
      }
      if (i === 70) {
        await b("View plan: Weekend city walk").click();
        await page.mouse.move(1, 1);
      }
      if (i === 88) {
        await b("Join local plan").click();
        await page.mouse.move(1, 1);
      }
      await page.screenshot({
        path: `qa/tribes-frames/${String(i).padStart(4, "0")}.png`,
      });
      const pause = 100 - (Date.now() - started);
      if (pause > 0) await page.waitForTimeout(pause);
    }
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
