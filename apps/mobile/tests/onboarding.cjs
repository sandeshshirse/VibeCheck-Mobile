const { chromium, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const fs = require("fs");
const { spawn } = require("child_process");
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
    const ctx = await browser.newContext({
        viewport: { width: 390, height: 1000 },
        reducedMotion: "reduce",
      }),
      page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const b = (n) => page.getByRole("button", { name: n, exact: true });
    const input = (n) => page.getByRole("textbox", { name: n, exact: true });
    const snap = async (n) => {
      await page.evaluate(() =>
        document.querySelectorAll("div").forEach((n) => {
          if (
            n.scrollHeight > n.clientHeight + 10 &&
            /auto|scroll/.test(getComputedStyle(n).overflowY)
          )
            n.scrollTop = 0;
        }),
      );
      await page.mouse.move(1, 1);
      await page.screenshot({ path: `qa/entry-${n}.png` });
      const r = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      fs.writeFileSync(
        `qa/axe-entry-${n}.json`,
        JSON.stringify(r.violations, null, 2),
      );
      expect(r.violations).toEqual([]);
    };
    await page.goto("http://127.0.0.1:8097");
    await expect(b("Next")).toBeVisible();
    await snap("welcome");
    await b("Next").click();
    await snap("intro");
    await b("Let’s go!").click();
    await snap("icebreakers");
    await expect(b("Next icebreaker")).toBeDisabled();
    await b("Drop a meme and disappear.").click();
    await b("Next icebreaker").click();
    await b("My personality is still loading.").click();
    await b("Choose my role").click();
    await snap("role");
    await b("I’m a student").click();
    await snap("signin");
    await b("Sign-in help").click();
    await snap("help");
    await b("Read privacy preview").click();
    await snap("privacy");
    await b("Go back").click();
    await b("Go back").click();
    await b("Sign in with Email").click();
    await b("Continue sign-in preview").click();
    await expect(
      page.getByText("Enter an email such as student@example.com."),
    ).toBeVisible();
    await snap("email-signin");
    await b("Go back").click();
    await b("Sign in with Phone").click();
    await b("Continue sign-in preview").click();
    await expect(
      page.getByText("Enter 10–15 digits, optionally starting with +."),
    ).toBeVisible();
    await b("Use sample sign-in details").click();
    await snap("phone-signin");
    await b("Go back").click();
    await b("Sign in with Google").click();
    await expect(
      page.getByText("Google OAuth is not connected yet.", { exact: false }),
    ).toBeVisible();
    await b("Continue with sample Google account").click();
    await snap("college-email");
    await b("Get verification code").click();
    await expect(
      page.getByText("Enter your college-issued email address."),
    ).toBeVisible();
    await b("Use sample college email").click();
    await b("Get verification code").click();
    await input("Six-digit verification code").fill("123456");
    await b("Verify sample code").click();
    await expect(
      page.getByText("Wrong sample code. Use 246810 to continue."),
    ).toBeVisible();
    await snap("otp");
    await input("Six-digit verification code").fill("246810");
    await b("Verify sample code").click();
    await snap("colleges");
    await input("Search college groups").fill("unknownxyz");
    await expect(
      page.getByText("No sample college matches this search.", {
        exact: false,
      }),
    ).toBeVisible();
    await b("Clear college search").click();
    await b("Can’t find my college").click();
    await snap("missing-college");
    await b("Back to college groups").click();
    await b("View ICEM").click();
    await snap("group");
    await b("Join this college group").click();
    await snap("id-empty");
    await expect(b("Review ID & details")).toBeDisabled();
    await b("Take ID photo").click();
    await expect(
      page.getByText("Use Choose ID image in this browser.", { exact: false }),
    ).toBeVisible();
    // Exercise actual browser image selection and replacement, not just the sample shortcut.
    const fileChooser = page.waitForEvent("filechooser");
    await b("Choose ID image").click();
    await (await fileChooser).setFiles("qa/entry-welcome.png");
    await expect(page.getByLabel("Selected college ID preview")).toBeVisible();
    await b("Remove ID image").click();
    await b("Use fictional sample ID").click();
    await snap("id");
    await b("Review ID & details").click();
    await b("Confirm & submit preview request").click();
    await expect(
      page.getByText(
        "Confirm that you want to share this information for review.",
      ),
    ).toBeVisible();
    await input("Phone number").fill("123");
    await b("Confirm & submit preview request").click();
    await expect(
      page.getByText("Enter 10–15 digits, optionally starting with +."),
    ).toBeVisible();
    await input("Phone number").fill("9000000000");
    await b("Allow admin review of these details").click();
    await snap("confirm");
    // Fail the durable write; request must stay editable and must not advance.
    await page.evaluate(() => {
      window._setItem = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k.includes("entry-preview")) throw Error("test");
        return window._setItem.call(this, k, v);
      };
    });
    await b("Confirm & submit preview request").click();
    await expect(
      page.getByText("Could not save this step.", { exact: false }),
    ).toBeVisible();
    await expect(input("Phone number")).toHaveValue("9000000000");
    await page.evaluate(() => (Storage.prototype.setItem = window._setItem));
    await b("Confirm & submit preview request").click();
    await snap("pending");
    await page.reload();
    await expect(b("Preview approval outcome")).toBeVisible();
    const saved = await page.evaluate(() =>
      localStorage.getItem("vibecheck.entry-preview.v1"),
    );
    expect(saved).not.toContain("9000000000");
    expect(saved).not.toContain("Sandesh");
    expect(saved).not.toContain("@indira");
    expect(saved).not.toContain("data:image");
    await b("Preview approval outcome").click();
    await b("Reject local preview request").click();
    await snap("rejected");
    await b("Update & resubmit").click();
    await b("Use fictional sample ID").click();
    await b("Review ID & details").click();
    await b("Allow admin review of these details").click();
    await b("Confirm & submit preview request").click();
    await b("Preview approval outcome").click();
    await b("Approve local preview request").click();
    await snap("approved");
    await b("Continue").click();
    await snap("hype");
    await b("Let’s build my profile").click();
    await b("Choose my avatar").click();
    await expect(page.getByText("Enter a display name.")).toBeVisible();
    await b("Use fictional profile details").click();
    await snap("profile");
    await b("Choose my avatar").click();
    await b("Choose avatar 9").click();
    await snap("avatar");
    await b("Preview my profile").click();
    await snap("profile-preview");
    await b("Keep profile & continue").click();
    await snap("created");
    await b("Continue to Vibe intro").click();
    await snap("vibe-intro");
    await b("Start Vibe test").click();
    await expect(b("Next question")).toBeDisabled();
    await b("Chill & relaxed").click();
    await snap("q1");
    await b("Next question").click();
    await page.reload();
    await expect(b("Music is my therapy")).toBeVisible();
    await b("Music is my therapy").click();
    await snap("q2");
    await b("Next question").click();
    await b("Mountains").click();
    await snap("q3");
    await b("Next question").click();
    await b("Listen without judging").click();
    await snap("q4");
    await b("Next question").click();
    await b("Bring the ideas").click();
    await snap("q5");
    await b("Next question").click();
    await b("Trust & honesty").click();
    await snap("q6");
    await b("See my Vibe summary").click();
    await snap("result");
    await b("Enter my college preview").click();
    await snap("home");
    await page.getByLabel("Profile tab").click();
    await expect(
      page.getByText("Sandesh Shirse", { exact: true }),
    ).toBeVisible();
    await page.reload();
    await expect(b("Open Travel & Trips Tribe")).toBeVisible();
    await b("Open Travel & Trips Tribe").click();
    await expect(page.getByLabel("Message the Tribe")).toBeVisible();
    // Expanded creator journey is verified separately in tests/admin.cjs.
    await page.setViewportSize({ width: 320, height: 780 });
    await snap("narrow");
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => document.activeElement !== document.body),
    ).toBeTruthy();
    expect(errors).toEqual([]);
    fs.writeFileSync(
      "qa/onboarding-verification.json",
      JSON.stringify(
        {
          checks: [
            "Student journey",
            "Expanded creator journey: tests/admin.cjs",
            "Google preview boundary",
            "Email and OTP validation",
            "Actual file selection and removal",
            "Private ID data excluded from persistence",
            "Durable write failure/retry",
            "Pending/rejected/approved resume",
            "Nine avatars",
            "Quiz six questions and interrupted resume",
            "Profile integration",
            "Student flow remains connected",
            "Keyboard and 320px",
            "Accessibility scans",
          ],
          runtimeErrors: errors,
        },
        null,
        2,
      ),
    );
    console.log("Onboarding checks passed");
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server.kill();
  }
})();
