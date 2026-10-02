const { chromium } = require("@playwright/test");
const { spawn } = require("child_process");
const fs = require("fs");
const server = spawn(
  "python",
  ["-m", "http.server", "8095", "--directory", "dist", "--bind", "127.0.0.1"],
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
    await page.goto("http://127.0.0.1:8095");
    await page
      .getByRole("button", { name: "Explore existing UI", exact: true })
      .click();
    await b("Explore expanded Duel").click();
    fs.mkdirSync("qa/duel-frames", { recursive: true });
    for (let i = 0; i < 160; i++) {
      const start = Date.now();
      if (i === 22) await b("Start a duel").click();
      if (i === 42) await b("Choose an opponent").click();
      if (i === 59) await b("Choose Riya Shah for duel").click();
      if (i === 77) {
        await b("Reveal after each question").click();
        await b("Start sample duel").click();
      }
      if (i === 91)
        await page
          .getByRole("button", { name: /^My duel answer:/ })
          .first()
          .click();
      if (i === 97) await b("Lock duel answer").click();
      if (i === 118) {
        await b("Next duel question").click();
        for (let n = 1; n < 10; n++) {
          await page
            .getByRole("button", { name: /^My duel answer:/ })
            .first()
            .click();
          await b("Lock duel answer").click();
          await b(n === 9 ? "See duel result" : "Next duel question").click();
        }
      }
      if (i === 141) await b("View duel leaderboard").click();
      await page.mouse.move(1, 1);
      await page.screenshot({
        path: `qa/duel-frames/${String(i).padStart(4, "0")}.png`,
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
