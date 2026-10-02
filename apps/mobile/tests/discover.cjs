const { chromium, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const server = spawn(
  "python",
  ["-m", "http.server", "8084", "--directory", "dist", "--bind", "127.0.0.1"],
  { stdio: "ignore" },
);
(async () => {
  let browser;
  const checks = [];
  try {
    for (let i = 0; i < 40; i++) {
      try {
        if ((await fetch("http://127.0.0.1:8084")).ok) break;
      } catch {}
      await new Promise((r) => setTimeout(r, 100));
    }
    browser = await chromium.launch({
      headless: true,
      executablePath: process.env.CHROMIUM_PATH,
      args: [
        "--no-sandbox",
        "--disable-gpu",
        "--disable-software-rasterizer",
        "--single-process",
        "--no-zygote",
      ],
    });
    const context = await browser.newContext({
      viewport: { width: 390, height: 1100 },
      deviceScaleFactor: 2,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    let errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const button = (n) => page.getByRole("button", { name: n, exact: true });
    const scan = async (name) => {
      const r = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      fs.writeFileSync(
        `qa/axe-${name}.json`,
        JSON.stringify(r.violations, null, 2),
      );
      expect(r.violations, name).toEqual([]);
    };
    await page.goto("http://127.0.0.1:8084");
    await page
      .getByRole("button", { name: "Explore existing UI", exact: true })
      .click();
    await button("Discover people").click();
    await expect(page.getByText("4 SAMPLE PEOPLE TO EXPLORE")).toBeVisible();
    await scan("discover");
    await page.mouse.move(1, 1);
    await page.screenshot({ path: "qa/discover.png" });
    checks.push("Profile tab opens Discover with four fictional people");
    const search = page.getByRole("textbox", { name: "Search students" });
    await search.fill("zoya");
    await expect(button("View Zoya Khan's profile")).toBeVisible();
    await expect(button("View Riya Shah's profile")).toHaveCount(0);
    await button("My college").click();
    await expect(
      page.getByText("Your people might be one filter away."),
    ).toBeVisible();
    await button("Reset filters").click();
    await button("My college").click();
    await expect(page.getByText("3 SAMPLE PEOPLE TO EXPLORE")).toBeVisible();
    await button("Coding").click();
    await expect(page.getByText("2 SAMPLE PEOPLE TO EXPLORE")).toBeVisible();
    await button("All colleges").click();
    await button("All vibes").click();
    checks.push(
      "Search, combined college/interest filters and empty-state reset",
    );
    const web = button("Reveal Riya Shah DNA categories");
    await expect(button("Hide Riya Shah DNA categories")).toHaveCount(0);
    await web.click();
    await expect(button("Hide Riya Shah DNA categories")).toHaveCount(0);
    await web.dblclick({ delay: 80 });
    await expect(button("Hide Riya Shah DNA categories")).toBeVisible();
    await page.screenshot({ path: "qa/discover-dna-revealed.png" });
    await button("Hide Riya Shah DNA categories").click();
    await web.scrollIntoViewIfNeeded();
    let bounds = await web.boundingBox();
    await page.mouse.move(
      bounds.x + bounds.width / 2,
      bounds.y + bounds.height / 2,
    );
    await page.mouse.down();
    await page.waitForTimeout(650);
    await page.mouse.up();
    await expect(button("Hide Riya Shah DNA categories")).toBeVisible();
    await button("Hide Riya Shah DNA categories").click();
    await button("Show Riya Shah DNA categories").focus();
    await page.keyboard.press("Enter");
    await expect(button("Hide Riya Shah DNA categories")).toBeVisible();
    checks.push(
      "DNA is hidden by default; double-tap, long-press and keyboard alternative reveal it",
    );
    await button("View Riya Shah's profile").click();
    await expect(
      page.getByRole("heading", { name: "Riya Shah", exact: true }),
    ).toBeVisible();
    await scan("student");
    await page.mouse.move(1, 1);
    await page.screenshot({ path: "qa/student-profile.png" });
    await button("Send request to Riya Shah").click();
    await expect(button("Cancel request to Riya Shah")).toBeVisible();
    await expect(
      page.getByText("Preview request saved. Nobody was notified."),
    ).toBeVisible();
    await button("Go back").click();
    await expect(page.getByText("1 pending →")).toBeVisible();
    await button("View pending requests").first().click();
    await expect(button("Cancel request to Riya Shah")).toBeVisible();
    await scan("requests");
    await page.mouse.move(1, 1);
    await page.screenshot({ path: "qa/requests.png" });
    checks.push("Student profile, send request and synchronized pending list");
    await button("Go back").click();
    await button("My profile").click();
    await page.reload();
    await expect
      .poll(
        async () =>
          (await page
            .getByRole("button", { name: "Explore existing UI", exact: true })
            .isVisible()) ||
          (await page
            .getByRole("button", { name: "Edit profile", exact: true })
            .isVisible()),
        { timeout: 10000 },
      )
      .toBe(true);
    if (
      await page
        .getByRole("button", { name: "Explore existing UI", exact: true })
        .isVisible()
    )
      await page
        .getByRole("button", { name: "Explore existing UI", exact: true })
        .click();
    await button("Discover people").click();
    await button("View pending requests").first().click();
    await expect(button("Cancel request to Riya Shah")).toBeVisible();
    await button("Cancel request to Riya Shah").click();
    await expect(
      page.getByText("Your next friendship starts with hello."),
    ).toBeVisible();
    await button("Find my people").click();
    checks.push(
      "Request survives reload; cancelling returns honest empty state",
    );
    await button("Go back").click();
    await button("Open my Vibe DNA").click();
    await button("Open my DNA Lab").click();
    await expect(button("Open Coding in DNA web")).toHaveCount(0);
    await button("Show my DNA categories").click();
    await expect(button("Open Coding in DNA web")).toBeVisible();
    await page.mouse.move(1, 1);
    await page.screenshot({ path: "qa/revised-dna-lab.png" });
    checks.push("Revised collapsed spiderweb also works in DNA Lab");
    await button("Go back").click();
    await button("Go back").click();
    await button("Discover people").click();
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await button("View Kabir Mehta's profile").click();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await button("Go back").click();
    }
    checks.push("Discover and student profiles reflow at 320, 390 and 768px");
    await button("Pause animations").click();
    await button("View Kabir Mehta's profile").click();
    await expect(button("Resume animations")).toBeVisible();
    checks.push("Shared reduced-motion setting applies to Discover and detail");
    await page.evaluate(() => {
      Storage.prototype.setItem = function () {
        throw Error("storage failure");
      };
    });
    await button("Send request to Kabir Mehta").click();
    await expect(
      page.getByText("Could not save. Please try again."),
    ).toBeVisible();
    await expect(button("Send request to Kabir Mehta")).toBeEnabled();
    await expect(button("Cancel request to Kabir Mehta")).toHaveCount(0);
    checks.push("Failed request stays unsent with retry available");
    expect(errors).toEqual([]);
    checks.push(
      "No browser runtime errors; Discover/detail/request accessibility scans pass",
    );
    fs.writeFileSync(
      "qa/discover-verification.json",
      JSON.stringify(
        {
          date: new Date().toISOString(),
          status: "passed",
          checks,
          backend: "not connected",
          nativeDeviceTesting: "not performed",
        },
        null,
        2,
      ),
    );
    console.log(checks.map((c) => "PASS " + c).join("\n"));
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
