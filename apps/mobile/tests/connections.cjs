const { chromium, expect } = require("@playwright/test");
const AxeBuilder = require("@axe-core/playwright").default;
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const root = path.resolve(__dirname, "../dist");
const server = http.createServer((request, response) => {
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname); }
  catch { response.writeHead(400).end(); return; }
  let file = path.resolve(root, `.${pathname}`);
  if (file !== root && !file.startsWith(`${root}${path.sep}`)) { response.writeHead(403).end(); return; }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    if (path.extname(pathname)) { response.writeHead(404).end(); return; }
    file = path.join(root, "index.html");
  }
  if (!fs.existsSync(file)) { response.writeHead(503).end("Run the web export first."); return; }
  const types = { ".html": "text/html", ".js": "application/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".ttf": "font/ttf" };
  response.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
  fs.createReadStream(file).pipe(response);
});
async function enterPreview(page) {
  const skip = page.getByRole("button", { name: "Skip splash animation", exact: true });
  if (await skip.count()) await skip.click();
  await page.getByRole("button", { name: "Explore existing UI", exact: true }).click();
}
(async () => {
  let browser;
  const checks = [];
  try {
    await new Promise((resolve, reject) => { server.once("error", reject); server.listen(8086, "127.0.0.1", resolve); });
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
      deviceScaleFactor: 2,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    const errors = [];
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
    await page.goto("http://127.0.0.1:8086");
    await enterPreview(page);
    await page.getByLabel("Discover tab", { exact: true }).click();
    await button("View pending requests").click();
    await button("Incoming requests").click();
    await expect(button("Accept request from Zoya Khan")).toBeVisible();
    await scan("incoming");
    await page.mouse.move(1, 1);
    await page.waitForTimeout(300);
    await page.screenshot({ path: "qa/incoming-requests.png" });
    await button("View mutual friends").click();
    await expect(
      page
        .getByText("Your circle starts with a hello.", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    await button("See incoming requests").click();
    await button("Decline request from Zoya Khan").click();
    await expect(button("Accept request from Zoya Khan")).toHaveCount(0);
    await button("Undo declined request").click();
    await expect(button("Accept request from Zoya Khan")).toBeVisible();
    checks.push("Incoming requests, empty mutuals and decline Undo");
    await button("Accept request from Zoya Khan").click();
    await expect(
      page
        .getByText("Zoya is now your mutual friend in this preview.", {
          exact: true,
        })
        .filter({ visible: true }),
    ).toBeVisible();
    await expect(button("Accept request from Zoya Khan")).toHaveCount(0);
    await button("See my new mutuals").click();
    await expect(
      page
        .getByText("1 mutual friend", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    await scan("friends");
    await page.mouse.move(1, 1);
    await page.waitForTimeout(300);
    await page.screenshot({ path: "qa/mutual-friends.png" });
    checks.push(
      "Accept atomically removes incoming request and adds mutual friend",
    );
    await button("Explore a round with Zoya").click();
    await expect(
      page
        .getByText("Try the whole round, locally.", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    await button("Choose Coding for friend round").click();
    await expect(
      page
        .getByText("Coding with Zoya", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    await expect(button("Choose Coding for friend round")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await scan("round-setup");
    await page.mouse.move(1, 1);
    await page.waitForTimeout(300);
    await page.screenshot({ path: "qa/friend-round-setup.png" });
    await button("Go back").click();
    checks.push(
      "Mutual-only round setup selects category without simulating a live game",
    );
    await button("View Zoya Khan's profile").click();
    await expect(
      page
        .getByText("Mutual friends · preview", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    await expect(button("Send request to Zoya Khan")).toHaveCount(0);
    await button("Go back").click();
    await page
      .getByRole("textbox", { name: "Search mutual friends" })
      .fill("notfound");
    await expect(
      page
        .getByText("No mutuals match those filters.", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    await button("Reset friend filters").click();
    await button("My college only").click();
    await expect(
      page
        .getByText("No mutuals match those filters.", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    await button("All my mutuals").click();
    checks.push("Mutual profile states and combined search/college filters");
    await page.reload();
    await expect(page.getByLabel("Home tab", { exact: true })).toBeVisible();
    await page.getByLabel("Discover tab", { exact: true }).click();
    await button("View pending requests").click();
    await button("Incoming requests").click();
    await expect(button("Accept request from Zoya Khan")).toHaveCount(0);
    await button("Accept request from Dev Kulkarni").click();
    await button("See my new mutuals").click();
    await expect(
      page
        .getByText("2 mutual friends", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    checks.push(
      "Acceptance survives reload without re-seeding accepted requests",
    );
    await button("Remove Zoya Khan from mutual friends").click();
    await button("Keep this friend").click();
    await expect(
      page
        .getByText("2 mutual friends", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    await button("Remove Zoya Khan from mutual friends").click();
    await page.waitForFunction(() =>
      Array.from(document.querySelectorAll('[aria-modal="true"]')).every(
        (node) => node.getAttribute("role") === "dialog",
      ),
    );
    await scan("friend-manage");
    await button("Remove preview friendship").click();
    await expect(
      page
        .getByText("1 mutual friend", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    await expect(button("View Zoya Khan's profile")).toHaveCount(0);
    checks.push(
      "Friend management confirmation, cancellation and synchronized removal",
    );
    await button("Go back").click();
    await button("Incoming requests").click();
    await expect(
      page
        .getByText("Inbox clear. Your pace, always.", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    await button("See my mutual friends").click();
    for (const width of [320, 390, 768]) {
      await page.setViewportSize({ width, height: 844 });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await button("Explore a round with Dev").click();
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await button("Go back").click();
    }
    checks.push("Incoming empty state and 320/390/768px friends/round layouts");
    await button("Remove Dev Kulkarni from mutual friends").click();
    await page.evaluate(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key.includes("connections-preview")) throw Error("storage failure");
        return original.call(this, key, value);
      };
    });
    await button("Remove preview friendship").click();
    await expect(
      page
        .getByText("Could not remove this friend. Please try again.", {
          exact: true,
        })
        .filter({ visible: true }),
    ).toBeVisible();
    await button("Keep this friend").click();
    await expect(
      page
        .getByText("1 mutual friend", { exact: true })
        .filter({ visible: true }),
    ).toBeVisible();
    checks.push("Failed removal keeps mutual friendship and permits retry");
    const failedBrowser = await chromium.launch({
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
    const failed = await failedBrowser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    await failed.addInitScript(() => {
      if (location.protocol !== "http:") return;
      localStorage.clear();
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key.includes("connections-preview")) throw Error("storage failure");
        return original.call(this, key, value);
      };
    });
    const f = await failed.newPage();
    await f.goto("http://127.0.0.1:8086");
    await enterPreview(f);
    await f
      .getByLabel("Discover tab", { exact: true })
      .click();
    await f
      .getByRole("button", { name: "View pending requests", exact: true })
      .click();
    await f.getByRole("button", { name: "Incoming requests", exact: true }).click();
    await f
      .getByRole("button", {
        name: "Accept request from Zoya Khan",
        exact: true,
      })
      .click();
    await expect(
      f.getByText("Could not save. Please try again."),
    ).toBeVisible();
    await expect(
      f.getByRole("button", {
        name: "Accept request from Zoya Khan",
        exact: true,
      }),
    ).toBeEnabled();
    await failedBrowser.close();
    checks.push("Failed acceptance leaves incoming request intact");
    const migrationBrowser = await chromium.launch({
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
    const migration = await migrationBrowser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
    });
    await migration.addInitScript(() => {
      if (location.protocol !== "http:") return;
      localStorage.clear();
      localStorage.setItem(
        "vibecheck.request-preview.v1",
        JSON.stringify(["riya", "zoya", "unknown", "riya"]),
      );
    });
    const m = await migration.newPage();
    await m.goto("http://127.0.0.1:8086");
    await enterPreview(m);
    await m
      .getByLabel("Discover tab", { exact: true })
      .click();
    await m
      .getByRole("button", { name: "View pending requests", exact: true })
      .click();
    await expect(
      m.getByRole("button", {
        name: "Cancel request to Riya Shah",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      m.getByRole("button", {
        name: "Cancel request to Zoya Khan",
        exact: true,
      }),
    ).toBeVisible();
    await m
      .getByRole("button", { name: "Incoming requests", exact: true })
      .click();
    await expect(
      m.getByRole("button", {
        name: "Accept request from Zoya Khan",
        exact: true,
      }),
    ).toHaveCount(0);
    await expect(
      m.getByRole("button", {
        name: "Accept request from Dev Kulkarni",
        exact: true,
      }),
    ).toBeVisible();
    await migrationBrowser.close();
    checks.push(
      "Legacy requests migrate with stable IDs and no incoming/outgoing overlap",
    );
    expect(errors).toEqual([]);
    checks.push("No browser runtime errors; four accessibility scans pass");
    fs.writeFileSync(
      "qa/connections-verification.json",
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
    if (server.listening) await new Promise((resolve) => server.close(resolve));
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
