const { chromium } = require("@playwright/test");
const { spawn } = require("child_process");
const fs = require("fs");
const server = spawn(
  "python",
  ["-m", "http.server", "8104", "--directory", "dist", "--bind", "127.0.0.1"],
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
    await page.goto("http://127.0.0.1:8104");
    const seed = JSON.parse(
      fs.readFileSync("qa/branding-final-state.json", "utf8"),
    );
    await page.evaluate((seed) => {
      localStorage.clear();
      Object.entries(seed).forEach(([k, v]) => localStorage.setItem(k, v));
    }, seed);
    await page.reload();
    await b("Campus branding").click();
    fs.mkdirSync("qa/branding-frames", { recursive: true });
    for (let frame = 0; frame < 450; frame++) {
      const start = Date.now();
      if (frame === 45) await b("Logo & identity").click();
      if (frame === 80) {
        await b("Logo preset book").click();
        await b("Save logo & continue").click();
      }
      if (frame === 110) await b("Save colours & continue").click();
      if (frame === 145) await b("Save identity & continue").click();
      if (frame === 175) {
        await b("Brand theme: Light").click();
        await b("Save style & continue").click();
      }
      if (frame === 210) await b("Preview theme: Dark").click();
      if (frame === 235) await b("Review branding summary").click();
      if (frame === 270) await b("Continue to branding publish").click();
      if (frame === 300) {
        await b("Review branding publication").click();
        await b("Publish campus branding").click();
      }
      if (frame === 335) await b("Open group management").click();
      if (frame === 375) await b("Manage group Design heads").click();
      if (frame === 410) await b("Group members").click();
      await page.mouse.move(1, 1);
      await page.screenshot({
        path: `qa/branding-frames/${String(frame).padStart(4, "0")}.png`,
      });
      await new Promise((r) =>
        setTimeout(r, Math.max(0, 1000 / 15 - (Date.now() - start))),
      );
    }
    console.log("450 animated branding/group frames captured");
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server.kill();
  }
})();
