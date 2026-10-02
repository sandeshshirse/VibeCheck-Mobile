const { chromium } = require("@playwright/test");
const { spawn } = require("child_process");
const fs = require("fs");
const server = spawn(
  "python",
  ["-m", "http.server", "8100", "--directory", "dist", "--bind", "127.0.0.1"],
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
    await page.goto("http://127.0.0.1:8100");
    await page.evaluate(() =>
      localStorage.setItem(
        "vibecheck.entry-preview.v1",
        JSON.stringify({
          version: 1,
          stage: "AdminWelcome",
          role: "creator",
          collegeId: "icem",
          customCollege: null,
          verified: false,
          approval: "none",
          reason: "",
          answers: [],
          username: "",
          publicName: "",
          publicBio: "",
          avatar: 0,
          complete: false,
          reviewDecision: "pending",
          reviewReason: "",
        }),
      ),
    );
    await page.reload();
    await b("Begin creator sign-in").waitFor();
    fs.mkdirSync("qa/admin-frames", { recursive: true });
    for (let frame = 0; frame < 480; frame++) {
      const start = Date.now();
      if (frame === 30) await b("Begin creator sign-in").click();
      if (frame === 55) await b("Sign in with Google").click();
      if (frame === 80) await b("Continue with sample Google account").click();
      if (frame === 105) {
        await b("Use sample college email").click();
        await b("Get verification code").click();
      }
      if (frame === 130) {
        await page
          .getByRole("textbox", {
            name: "Six-digit verification code",
            exact: true,
          })
          .fill("246810");
        await b("Verify sample code").click();
      }
      if (frame === 155) await b("Use fictional admin details").click();
      if (frame === 180) await b("Continue to ID review").click();
      if (frame === 205) await b("Use fictional admin ID").click();
      if (frame === 230) await b("Review admin ID details").click();
      if (frame === 255) {
        await page
          .getByRole("switch", {
            name: "Confirm permission to review admin ID",
          })
          .click();
        await b("Confirm admin identity").click();
      }
      if (frame === 280) {
        await b("Use sample community").click();
        await b("Save group & continue").click();
      }
      if (frame === 315) await b("Save & preview branding").click();
      if (frame === 340) await b("Continue to access settings").click();
      if (frame === 365) await b("Complete setup").click();
      if (frame === 390) await b("Open admin portal").click();
      if (frame === 420) await b("Review join requests").click();
      if (frame === 450) await b("View Soul Aarohi Patil").click();
      await page.mouse.move(1, 1);
      await page.screenshot({
        path: `qa/admin-frames/${String(frame).padStart(4, "0")}.png`,
      });
      await new Promise((r) =>
        setTimeout(r, Math.max(0, 1000 / 15 - (Date.now() - start))),
      );
    }
    console.log("480 animated admin UI frames captured");
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server.kill();
  }
})();
