const { chromium, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const { spawn } = require("child_process");
const fs = require("fs");
const server = spawn(
  "python",
  ["-m", "http.server", "8103", "--directory", "dist", "--bind", "127.0.0.1"],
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
      }),
      page = await context.newPage(),
      errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const b = (n) => page.getByRole("button", { name: n, exact: true }),
      i = (n) => page.getByRole("textbox", { name: n, exact: true }),
      t = (n) =>
        page.getByText(n, { exact: true }).filter({ visible: true }).first();
    const back = () => b("Go back").click(),
      dash = () => b("Dashboard tab").click();
    const shots = [];
    async function snap(n) {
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
      await page.screenshot({ path: `qa/branding-${n}.png` });
      shots.push(n);
      const r = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      fs.writeFileSync(
        `qa/axe-branding-${n}.json`,
        JSON.stringify(r.violations, null, 2),
      );
      expect(r.violations).toEqual([]);
    }
    await page.goto("http://127.0.0.1:8103");
    const seed = JSON.parse(fs.readFileSync("qa/vp-seed.json", "utf8"));
    await page.evaluate((seed) => {
      localStorage.clear();
      Object.entries(seed).forEach(([k, v]) => localStorage.setItem(k, v));
    }, seed);
    await page.reload();
    await b("Campus branding").click();
    await expect(
      page.getByRole("img", {
        name: "School doodle with clock tower, yellow flag, trees, clouds and stars",
      }),
    ).toBeVisible();
    fs.writeFileSync(
      "../VibeCheck_School_Doodle.svg",
      await page
        .getByRole("img", {
          name: "School doodle with clock tower, yellow flag, trees, clouds and stars",
        })
        .locator("svg")
        .evaluate((svg) => {
          const c = svg.cloneNode(true);
          c.setAttribute("xmlns", "http://www.w3.org/2000/svg");
          c.setAttribute("width", "1080");
          c.setAttribute("height", "735");
          return c.outerHTML;
        }),
    );
    await snap("home");
    await b("Logo & identity").click();
    await b("Logo preset tree").click();
    await snap("logo");
    await b("Save logo & continue").click();
    await i("Brand primary hex colour").fill("bad");
    await b("Save colours & continue").click();
    await expect(
      t("Use six-digit hex colours, for example #7152A3."),
    ).toBeVisible();
    await expect(i("Brand primary hex colour")).toBeFocused();
    await expect(i("Brand primary hex colour")).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    await i("Brand primary hex colour").fill("#7152A3");
    await b("secondary colour #D9C9F2").click();
    await snap("colours");
    await b("Save colours & continue").click();
    await i("Brand group name").fill("");
    await b("Save identity & continue").click();
    await expect(
      t("Enter a group name of at least 3 characters."),
    ).toBeVisible();
    await expect(i("Brand group name")).toBeFocused();
    await i("Brand group name").fill("VibeCheck ICEM");
    await i("Brand tagline (optional)").fill("One campus. Infinite vibes.");
    await b("Group icon shield").click();
    await snap("identity");
    await b("Save identity & continue").click();
    await b("Brand theme: Dark").click();
    await b("Brand style: Soft").click();
    await snap("style");
    await b("Save style & continue").click();
    await snap("preview-dark");
    await b("Preview theme: Light").click();
    await b("Brand preview view: VP view").click();
    await snap("preview-vp");
    await b("Preview more screens").click();
    await snap("more-preview");
    await back();
    await b("Review branding summary").click();
    await snap("summary");
    await b("Continue to branding publish").click();
    await snap("publish");
    await b("Review branding publication").click();
    await page.evaluate(() => {
      window.originalSet = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k === "vibecheck.admin-preview.v1") throw Error("test");
        return window.originalSet.call(this, k, v);
      };
    });
    await b("Publish campus branding").click();
    await expect(
      page
        .getByText("Could not save. Your draft is still here. Try again.")
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
    await page.evaluate(() => (Storage.prototype.setItem = window.originalSet));
    await b("Publish campus branding").click();
    await snap("published");
    await b("View published campus branding").click();
    await expect(t("VibeCheck ICEM")).toBeVisible();
    await expect(t("One campus. Infinite vibes.")).toBeVisible();
    await snap("published-member");
    await back();
    await b("Open group management").click();
    await snap("groups");
    await i("Search managed groups").fill("nonsense");
    await expect(
      t("No matching groups. Clear the search or choose All."),
    ).toBeVisible();
    await b("Clear managed group search").click();
    await expect(i("Search managed groups")).toBeFocused();
    await b("Create new group").click();
    await i("New group name").fill("Design heads");
    await i("New group description").fill(
      "A campus community for curious visual creators.",
    );
    await b("New group category: Club").click();
    await snap("create-group");
    await b("Create campus topic group").click();
    await b("Manage group Design heads").click();
    await snap("group-detail");
    await b("Group members").click();
    await snap("empty-members");
    await b("Add students to group").click();
    await snap("add-students");
    await b("Add Aarav Sharma to group").click();
    await b("Confirm student addition").click();
    await expect(t("Aarav Sharma")).toBeVisible();
    await b("Add students to group").click();
    await b("Add Ishita Singh to group").click();
    await b("Confirm student addition").click();
    await snap("members");
    await i("Search group members").fill("ishita.writes");
    await expect(t("Ishita Singh")).toBeVisible();
    await b("Clear group member search").click();
    await b("Promote Aarav Sharma").click();
    await snap("promote");
    await b("Review member promotion").click();
    await b("Confirm member promotion").click();
    await b("Member role filter: Moderators").click();
    await expect(t("Aarav Sharma")).toBeVisible();
    await b("Member role filter: All").click();
    await b("Remove Ishita Singh from group").click();
    await b("Review member removal").click();
    await expect(t("Choose a reason for removal.")).toBeVisible();
    await b("Removal reason: Requested removal").click();
    await i("Removal note (optional)").fill(
      "Student prefers a different campus club.",
    );
    await snap("remove");
    await b("Review member removal").click();
    await b("Confirm group member removal").click();
    await expect(t("Ishita Singh")).toHaveCount(0);
    await back();
    await b("Group settings").click();
    await page.getByRole("switch", { name: "Public post approval" }).uncheck();
    await page
      .getByRole("switch", { name: "Mute group notifications" })
      .check();
    await b("Who can post?: VPs & moderators").click();
    await b("Group mark: torch").click();
    await snap("group-settings");
    await b("Save group settings").click();
    await b("Group events").click();
    await b("Create group event").click();
    await i("Group event title").fill("Sketch & chai");
    await i("Event timing (include date and IST)").fill(
      "Friday, 9 October 2026 · 16:00 IST",
    );
    await i("Event venue").fill("Campus library courtyard");
    await snap("create-event");
    await b("Save local group event").click();
    await expect(t("Sketch & chai")).toBeVisible();
    await snap("events");
    await back();
    await b("College information").click();
    await snap("college");
    await b("Manage campus members").click();
    await expect(b("Remove You (group creator) from group")).toBeDisabled();
    await expect(b("Promote You (group creator)")).toBeDisabled();
    await b("Promote Diya Mehta").click();
    await b("Promote to: VP").click();
    await b("Review member promotion").click();
    await b("Confirm member promotion").click();
    await expect(b("Remove Diya Mehta from group")).toBeDisabled();
    await dash();
    await b("Manage VPs").click();
    await expect(t("2 of 3 VP seats occupied")).toBeVisible();
    await b("Appoint Ishita Singh as VP").click();
    await b("Confirm VP seat change").click();
    await expect(t("3 of 3 VP seats occupied")).toBeVisible();
    await dash();
    await b("Groups tab").click();
    await b("Manage college community").click();
    await b("Group members").click();
    await b("Promote Aarav Sharma").click();
    await b("Promote to: VP").click();
    await expect(b("Review member promotion")).toBeDisabled();
    await snap("seat-limit");
    await dash();
    await b("Campus branding").click();
    await b("Logo & identity").click();
    await b("Logo preset book").click();
    await back();
    await b("Keep editing").click();
    await expect(b("Logo preset book")).toHaveAttribute("aria-pressed", "true");
    await back();
    await b("Discard changes").click();
    await page.reload();
    await b("Groups tab").click();
    await b("Manage group Design heads").click();
    await b("Group settings").click();
    await expect(
      page.getByRole("switch", { name: "Mute group notifications" }),
    ).toBeChecked();
    await expect(b("Group mark: torch")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await back();
    await b("Group members").click();
    await expect(t("Aarav Sharma")).toBeVisible();
    await expect(t("Ishita Singh")).toHaveCount(0);
    await page.setViewportSize({ width: 320, height: 780 });
    await snap("narrow");
    await page.keyboard.press("Tab");
    expect(
      await page.evaluate(() => document.activeElement !== document.body),
    ).toBeTruthy();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
    ).toBe(false);
    expect(errors).toEqual([]);
    fs.writeFileSync(
      "qa/branding-final-state.json",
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
      "qa/branding-verification.json",
      JSON.stringify(
        {
          checks: [
            "School doodle across reference flows",
            "Draft steps and atomic public branding commit",
            "Presets/colours/style/light-dark/user-VP previews",
            "Invalid form correction/focus",
            "Publication failure/retry and shared public identity",
            "Group creation/search/filters",
            "Add verified students to topic",
            "Original names/handles + moderator role",
            "Removal reason confirmation + topic/campus separation",
            "Group preferences + local events",
            "Permanent creator + max 3 VP seats",
            "Dirty draft and reload restoration",
            "320px keyboard/reduced motion",
            "WCAG scans",
          ],
          screens: shots,
          runtimeErrors: errors,
        },
        null,
        2,
      ),
    );
    console.log("Branding and group checks passed");
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server.kill();
  }
})();
