const { chromium } = require("@playwright/test");
const { spawn } = require("child_process");
const fs = require("fs");
const server = spawn(
  "python",
  ["-m", "http.server", "8098", "--directory", "dist", "--bind", "127.0.0.1"],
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
      reducedMotion: "no-preference",
    });
    const page = await ctx.newPage();
    const b = (n) => page.getByRole("button", { name: n, exact: true });
    await page.goto("http://127.0.0.1:8098");
    fs.mkdirSync("qa/entry-frames", { recursive: true });
    for (let i = 0; i < 410; i++) {
      const start = Date.now();
      if (i === 40) await b("Next").click();
      if (i === 55) await b("Let’s go!").click();
      if (i === 70) {
        await b("Drop a meme and disappear.").click();
        await b("Next icebreaker").click();
      }
      if (i === 85) {
        await b("My personality is still loading.").click();
        await b("Choose my role").click();
      }
      if (i === 102) await b("I’m a student").click();
      if (i === 118) await b("Sign in with Google").click();
      if (i === 130) await b("Continue with sample Google account").click();
      if (i === 146) {
        await b("Use sample college email").click();
        await b("Get verification code").click();
      }
      if (i === 159) {
        await page
          .getByRole("textbox", {
            name: "Six-digit verification code",
            exact: true,
          })
          .fill("246810");
        await b("Verify sample code").click();
      }
      if (i === 172) await b("View ICEM").click();
      if (i === 185) await b("Join this college group").click();
      if (i === 198) await b("Use fictional sample ID").click();
      if (i === 210) {
        await b("Review ID & details").click();
        await b("Allow admin review of these details").click();
      }
      if (i === 226) await b("Confirm & submit preview request").click();
      if (i === 242) {
        await b("Preview approval outcome").click();
        await b("Approve local preview request").click();
      }
      if (i === 253) await b("Continue").click();
      if (i === 265) {
        await b("Let’s build my profile").click();
        await b("Use fictional profile details").click();
      }
      if (i === 281) {
        await b("Choose my avatar").click();
        await b("Choose avatar 9").click();
      }
      if (i === 295) await b("Preview my profile").click();
      if (i === 309) {
        await b("Keep profile & continue").click();
        await b("Continue to Vibe intro").click();
      }
      if (i === 320) {
        await b("Start Vibe test").click();
        await b("Chill & relaxed").click();
      }
      if (i === 332) {
        await b("Next question").click();
        await b("Music is my therapy").click();
      }
      if (i === 343) {
        await b("Next question").click();
        await b("Mountains").click();
      }
      if (i === 354) {
        await b("Next question").click();
        await b("Listen without judging").click();
      }
      if (i === 365) {
        await b("Next question").click();
        await b("Bring the ideas").click();
      }
      if (i === 376) {
        await b("Next question").click();
        await b("Trust & honesty").click();
      }
      if (i === 387) await b("See my Vibe summary").click();
      if (i === 399) await b("Enter my college preview").click();
      await page.mouse.move(1, 1);
      await page.screenshot({
        path: `qa/entry-frames/${String(i).padStart(4, "0")}.png`,
      });
      if (i < 40 && i % 5 === 0)
        await page.screenshot({
          path: `qa/entry-splash-${String(i).padStart(2, "0")}.png`,
        });
      await new Promise((r) =>
        setTimeout(r, Math.max(0, 100 - (Date.now() - start))),
      );
    }
    console.log("410 animated UI frames captured");
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server.kill();
  }
})();
