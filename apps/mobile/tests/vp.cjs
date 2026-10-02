const { chromium, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { spawn } = require("child_process");
const fs = require("fs");
const server = spawn(
  "python",
  ["-m", "http.server", "8101", "--directory", "dist", "--bind", "127.0.0.1"],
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
      reducedMotion: "reduce",
      acceptDownloads: true,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const b = (n) => page.getByRole("button", { name: n, exact: true }),
      i = (n) => page.getByRole("textbox", { name: n, exact: true }),
      text = (n) =>
        page.getByText(n, { exact: true }).filter({ visible: true });
    const back = () => b("Go back").click(),
      dash = () => b("Dashboard tab").click();
    const shots = [];
    async function snap(name) {
      await page.evaluate(() =>
        document.querySelectorAll("div").forEach((d) => {
          if (
            d.scrollHeight > d.clientHeight + 10 &&
            /auto|scroll/.test(getComputedStyle(d).overflowY)
          )
            d.scrollTop = 0;
        }),
      );
      await page.mouse.move(1, 1);
      await page.screenshot({ path: `qa/vp-${name}.png` });
      shots.push(name);
      const result = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      fs.writeFileSync(
        `qa/axe-vp-${name}.json`,
        JSON.stringify(result.violations, null, 2),
      );
      expect(result.violations).toEqual([]);
    }
    await page.goto("http://127.0.0.1:8101");
    const seed = JSON.parse(fs.readFileSync("qa/vp-seed.json", "utf8"));
    await page.evaluate((seed) => {
      localStorage.clear();
      Object.entries(seed).forEach(([k, v]) => localStorage.setItem(k, v));
    }, seed);
    await page.reload();
    await b("Review join requests").waitFor();
    await snap("dashboard");
    await b("Review join requests").click();
    await snap("souls");
    await b("Soul filter: Flagged").click();
    await expect(
      text("No matching Souls. Change the filter or clear your search."),
    ).toBeVisible();
    await b("Soul filter: Pending").click();
    await b("View Soul Aarohi Patil").click();
    await b("Reject Soul").click();
    await expect(
      text("Add a clear reason of at least 5 characters."),
    ).toBeVisible();
    await i("VP rejection reason").fill("Please provide a clearer college ID.");
    await snap("review");
    await b("Approve Soul").click();
    await b("Confirm VP decision").click();
    await b("Soul filter: Approved").click();
    await expect(b("View Soul Aarohi Patil")).toBeVisible();
    await b("Soul filter: Pending").click();
    await b("View Soul Kabir Shah").click();
    await i("VP rejection reason").fill(
      "College name must be visible on your ID.",
    );
    await b("Reject Soul").click();
    await b("Confirm VP decision").click();
    await b("Soul filter: Rejected").click();
    await expect(b("View Soul Kabir Shah")).toBeVisible();
    await b("Soul filter: All").click();
    await i("Search name, username or ID").fill("ishita.writes");
    await expect(b("View Soul Ishita Singh")).toBeVisible();
    await expect(b("View Soul Aarav Sharma")).toHaveCount(0);
    await b("Clear Soul search").click();
    await expect(i("Search name, username or ID")).toBeFocused();
    await dash();
    await b("Manage VPs").click();
    await expect(b("Creator seat is permanent")).toBeDisabled();
    for (const name of ["Aarav Sharma", "Ishita Singh"]) {
      await b(`Appoint ${name} as VP`).click();
      await b("Confirm VP seat change").click();
    }
    await expect(text("3 of 3 VP seats occupied")).toBeVisible();
    await expect(b("Appoint Diya Mehta as VP")).toBeDisabled();
    await snap("vp-team");
    await b("Edit delegated VP access").click();
    await page
      .getByRole("switch", { name: "Allow VP polls", exact: true })
      .check();
    await page
      .getByRole("switch", { name: "Allow VP dna", exact: true })
      .uncheck();
    await snap("access");
    await b("Save VP permissions").click();
    await b("Preview role: Aarav Sharma").click();
    await expect(b("Remove VP Ishita Singh")).toBeDisabled();
    await expect(b("Edit delegated VP access")).toBeDisabled();
    await dash();
    await b("Manage DNA categories").click();
    await expect(
      page.getByText("Your delegated VP role cannot use this section.", {
        exact: false,
      }),
    ).toBeVisible();
    await expect(b("Create DNA category")).toBeDisabled();
    await snap("permission-denied");
    await dash();
    await b("Manage VPs").click();
    await b("Preview role: Creator").click();
    await b("Remove VP Ishita Singh").click();
    await b("Confirm VP seat change").click();
    await expect(text("2 of 3 VP seats occupied")).toBeVisible();
    await b("Appoint Diya Mehta as VP").click();
    await b("Confirm VP seat change").click();
    await dash();
    await b("Manage members").click();
    await b("Soul filter: All").click();
    await b("View Soul You (group creator)").click();
    await expect(b("Protected VP member")).toBeDisabled();
    await back();
    await b("View Soul Aarav Sharma").click();
    await expect(b("Protected VP member")).toBeDisabled();
    await back();
    await b("View Soul Aarohi Patil").click();
    await b("Remove sample Soul").click();
    await b("Confirm VP decision").click();
    await expect(b("View Soul Aarohi Patil")).toHaveCount(0);
    await dash();
    await b("Announcements").click();
    await b("Write VP announcement").click();
    await b("Review VP announcement").click();
    await expect(text("Add a title and message.")).toBeVisible();
    await i("VP announcement title").fill("Welcome, campus crew!");
    await i("VP announcement message").fill(
      "Meet your people at the Friday campus mixer.",
    );
    const chooser = page.waitForEvent("filechooser");
    await b("Attach announcement image").click();
    await (
      await chooser
    ).setFiles({
      name: "community.png",
      mimeType: "image/png",
      buffer: fs.readFileSync("qa/demo-community-logo.png"),
    });
    await snap("announcement-creator");
    await b("Review VP announcement").click();
    await b("Publish VP announcement").click();
    await snap("announcements");
    await dash();
    await b("Community polls").click();
    await b("Create VP poll").click();
    await i("VP poll question").fill("Where should we hang out?");
    await i("VP poll option 1").fill("Campus cafe");
    await i("VP poll option 2").fill("Campus cafe");
    await b("Use tomorrow at 18:00 IST").click();
    await b("Review VP poll").click();
    await expect(
      page.getByText("Add a question, 2–6 different choices", { exact: false }),
    ).toBeVisible();
    await i("VP poll option 2").fill("College garden");
    for (let n = 3; n <= 6; n++) {
      await b("Add poll option").click();
      await i(`VP poll option ${n}`).fill(`Hangout ${n}`);
    }
    await expect(b("Add poll option")).toBeDisabled();
    await b("Remove poll option 6").click();
    await b("Poll type: Multiple choice").click();
    await i("Poll closing date (YYYY-MM-DD)").fill("2026-02-30");
    await b("Review VP poll").click();
    await expect(
      page.getByText("Add a question, 2–6 different choices", { exact: false }),
    ).toBeVisible();
    await b("Use tomorrow at 18:00 IST").click();
    await snap("poll-creator");
    await b("Review VP poll").click();
    await b("Publish VP poll").click();
    await snap("polls");
    await b("View poll Where should we hang out?").click();
    await snap("poll-detail");
    await back();
    await b("Close poll Where should we hang out?").click();
    await b("Confirm poll close").click();
    await dash();
    await b("Manage DNA categories").click();
    await b("Create DNA category").click();
    await b("Review DNA category").click();
    await expect(
      page.getByText("Use a unique title", { exact: false }),
    ).toBeVisible();
    await b("Use campus creativity example").click();
    await snap("dna-creator");
    await b("Review DNA category").click();
    await page.evaluate(() => {
      window.originalSet = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k === "vibecheck.vp-control.v1") throw Error("test");
        return window.originalSet.call(this, k, v);
      };
    });
    await b("Publish DNA category").click();
    await expect(
      page
        .getByText("Could not save VP controls.", { exact: false })
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
    await page.evaluate(() => (Storage.prototype.setItem = window.originalSet));
    await b("Publish DNA category").click();
    await snap("dna-manager");
    await b("Preview student community DNA").click();
    await expect(b("Open Campus creativity in DNA web")).toHaveCount(0);
    await snap("dna-hidden");
    await b("Show community DNA categories").click();
    await expect(b("Open Campus creativity in DNA web")).toBeVisible();
    await snap("dna-revealed");
    await b("Open Campus creativity in DNA web").click();
    await b("Community DNA tag Design").click();
    await b("DNA choice: Sketch a new idea").click();
    await snap("dna-student");
    await b("Save my community DNA").click();
    await back();
    await b("Archive Campus creativity").click();
    await b("Confirm category archive").click();
    await b("Preview student community DNA").click();
    await expect(
      text("Your community hasn’t published a DNA category yet."),
    ).toBeVisible();
    await back();
    await b("Restore Campus creativity").click();
    await b("Publish Campus creativity").click();
    await dash();
    await b("Groups tab").click();
    await i("VP new topic group").fill("Campus makers");
    await b("Add VP topic group").click();
    await expect(b("Manage group Campus makers")).toBeVisible();
    await snap("groups");
    await b("Manage group Campus makers").click();
    await snap("group-detail");
    await b("Announce to this topic").click();
    await expect(b("Announcement audience: Campus makers")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await back();
    await dash();
    await b("View all quick actions").click();
    await snap("quick-actions");
    await b("View reports").click();
    await b("Mark sample report reviewed").click();
    await b("Confirm report outcome").click();
    await expect(text("Status: reviewed")).toBeVisible();
    await snap("reports");
    await dash();
    await b("Analytics tab").click();
    await b("Analytics period: 7D").click();
    await snap("analytics");
    await b("View detailed report").click();
    await snap("activity");
    await dash();
    await b("View as a member").click();
    await expect(text("Welcome, campus crew!")).toBeVisible();
    await expect(text("Where should we hang out?")).toBeVisible();
    await expect(
      page.getByRole("img", { name: "Published announcement image" }),
    ).toBeVisible();
    await snap("member-preview");
    await back();
    await b("Settings tab").click();
    await snap("settings");
    await b("Profile information").click();
    await i("VP display name").fill("VP Campus Creator");
    await snap("profile");
    await b("Save VP display name").click();
    await b("Sign-in & account security").click();
    await snap("account");
    await back();
    await b("Notification preferences").click();
    await page
      .getByRole("switch", { name: "VP notifications enabled" })
      .uncheck();
    await snap("notifications");
    await back();
    await b("Privacy & personal messages").click();
    await snap("privacy");
    await back();
    await b("Export community summary").click();
    await snap("export");
    await b("Review summary export").click();
    const download = page.waitForEvent("download");
    await b("Download VP summary").click();
    const file = await download;
    const payload = fs.readFileSync(await file.path(), "utf8");
    for (const forbidden of [
      "aarav.vibes",
      "90000",
      "example.com",
      "SAMPLE/",
      "Sketch a new idea",
      "creator.vp",
    ])
      expect(payload).not.toContain(forbidden);
    await back();
    await b("VP help & support").click();
    await snap("help");
    await back();
    await b("Log out of VP preview").click();
    await snap("logout");
    await b("End VP navigation preview").click();
    await b("Resume VP panel").click();
    await b("Announcements").click();
    await b("Write VP announcement").click();
    await i("VP announcement title").fill("Unsaved draft");
    await back();
    await b("Keep editing").click();
    await expect(i("VP announcement title")).toHaveValue("Unsaved draft");
    await back();
    await b("Discard changes").click();
    await dash();
    await page.reload();
    await b("Manage VPs").click();
    await expect(text("3 of 3 VP seats occupied")).toBeVisible();
    await expect(b("Creator seat is permanent")).toBeDisabled();
    await dash();
    await b("Manage DNA categories").click();
    await b("Preview student community DNA").click();
    await b("Show community DNA categories").click();
    await b("Open Campus creativity in DNA web").click();
    await expect(b("DNA choice: Sketch a new idea · selected")).toBeVisible();
    await page.setViewportSize({ width: 320, height: 780 });
    await snap("narrow");
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => document.activeElement !== document.body),
    ).toBeTruthy();
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
    fs.writeFileSync(
      "qa/vp-final-state.json",
      JSON.stringify(
        await page.evaluate(() =>
          Object.fromEntries(
            Object.entries(localStorage).filter(([k]) =>
              k.startsWith("vibecheck"),
            ),
          ),
        ),
        null,
        2,
      ),
    );
    fs.writeFileSync(
      "qa/vp-verification.json",
      JSON.stringify(
        {
          checks: [
            "Three-seat cap and permanent creator",
            "Approved active members only",
            "Delegated permission restrictions",
            "Original name + username search",
            "Approve/reject + reason + removal",
            "Actual public image + member bulletin",
            "2–6 distinct poll answers + valid IST closing + close",
            "DNA publish/draft/archive + hidden web + student answer persistence",
            "Save failure/retry",
            "Safe summary export",
            "Reports/analytics/notifications",
            "Dirty guard",
            "320px keyboard + reduced motion",
            "WCAG scans",
          ],
          screens: shots,
          runtimeErrors: errors,
        },
        null,
        2,
      ),
    );
    console.log("VP panel checks passed");
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    if (browser) await browser.close();
    server.kill();
  }
})();
