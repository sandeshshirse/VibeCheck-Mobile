const { chromium } = require("@playwright/test");
const { spawn } = require("child_process");
const fs = require("fs");
const server = spawn(
  "python",
  ["-m", "http.server", "8102", "--directory", "dist", "--bind", "127.0.0.1"],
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
    const page = await browser.newPage({
      viewport: { width: 390, height: 1000 },
      reducedMotion: "no-preference",
    });
    const b = (n) => page.getByRole("button", { name: n, exact: true });
    await page.goto("http://127.0.0.1:8102");
    const seed = JSON.parse(fs.readFileSync("qa/vp-final-state.json", "utf8"));
    await page.evaluate((seed) => {
      localStorage.clear();
      Object.entries(seed).forEach(([k, v]) => localStorage.setItem(k, v));
    }, seed);
    await page.reload();
    await b("Review join requests").waitFor();
    fs.mkdirSync("qa/vp-frames", { recursive: true });
    for (let frame = 0; frame < 450; frame++) {
      const start = Date.now();
      if (frame === 35) await b("Manage VPs").click();
      if (frame === 80) await b("Dashboard tab").click();
      if (frame === 100) await b("Groups tab").click();
      if (frame === 140) await b("Analytics tab").click();
      if (frame === 190) await b("Dashboard tab").click();
      if (frame === 210) await b("Manage DNA categories").click();
      if (frame === 250) await b("Preview student community DNA").click();
      if (frame === 285) await b("Show community DNA categories").click();
      if (frame === 330) await b("Open Campus creativity in DNA web").click();
      if (frame === 380) {
        await b("Go back").click();
        await b("Go back").click();
      }
      if (frame === 405) await b("Settings tab").click();
      await page.mouse.move(1, 1);
      await page.screenshot({
        path: `qa/vp-frames/${String(frame).padStart(4, "0")}.png`,
      });
      await new Promise((r) =>
        setTimeout(r, Math.max(0, 1000 / 15 - (Date.now() - start))),
      );
    }
    console.log("450 animated VP frames captured");
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server.kill();
  }
})();
