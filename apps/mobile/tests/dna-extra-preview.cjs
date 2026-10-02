const { chromium } = require("@playwright/test");
const { spawn } = require("child_process");
const fs = require("fs");
const server = spawn(
  "python",
  ["-m", "http.server", "8093", "--directory", "dist", "--bind", "127.0.0.1"],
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
    await page.goto("http://127.0.0.1:8093");
    await page
      .getByRole("button", { name: "Explore existing UI", exact: true })
      .click();
    await b("Open my Vibe DNA").click();
    await b("Open DNA overview and tools").click();
    fs.mkdirSync("qa/dnaextra-frames", { recursive: true });
    for (let i = 0; i < 100; i++) {
      const started = Date.now();
      if (i === 18) await b("Edit my DNA descriptions").click();
      if (i === 30) await b("Creativity: Very like me").click();
      if (i === 40) await b("Save DNA descriptions").click();
      if (i === 55) await b("View DNA by category").click();
      if (i === 68) {
        await b("Go back").click();
        await b("Explore compatibility rings").click();
      }
      if (i === 85) {
        await b("Go back").click();
        await b("Open mini DNA preview").click();
      }
      await page.mouse.move(1, 1);
      await page.screenshot({
        path: `qa/dnaextra-frames/${String(i).padStart(4, "0")}.png`,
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
