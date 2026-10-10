const { chromium, expect: baseExpect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { createRequire } = require('node:module');
const { randomBytes } = require('node:crypto');
const { createServer } = require('node:net');
const fs = require('node:fs');
const http = require('node:http');
const { tmpdir } = require('node:os');
const path = require('node:path');
const requireBackend = createRequire(path.resolve(__dirname, '../../../backend/functions/package.json'));
const { initializeApp, deleteApp } = requireBackend('firebase-admin/app');
const { getAuth } = requireBackend('firebase-admin/auth');
const { getFirestore } = requireBackend('firebase-admin/firestore');
const introCatalogue = require('../src/features/onboarding/data/intro-vibe.json');

const project = 'demo-vibecheck-local';
if (process.env.GCLOUD_PROJECT !== project || process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080' || process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099') {
  throw new Error('Set demo-vibecheck-local emulator environment before running this harness.');
}
if (!process.env.CHROMIUM_PATH) throw new Error('Set CHROMIUM_PATH to installed Chrome.');
const expect = baseExpect.configure({ timeout: 30000 });
const runId = `${Date.now().toString(36)}${randomBytes(4).toString('hex')}`;
const collegeId = `discover-browser-${runId}`;
const collegeLabel = `BROWSER TEST ${runId.slice(-6).toUpperCase()}`;
const uidAt = (index) => `${runId}-u${String(index).padStart(3, '0')}`;
const emailFor = (name) => `discover-${name}-${runId}@example.test`;
const password = 'DiscoverBrowser-2026!';
const accounts = {
  first: { uid: uidAt(0), email: emailFor('first') },
  second: { uid: uidAt(1), email: emailFor('second') },
};
const authUids = [];
const seededUids = [];
const completedSetup = (username) => ({
  version: introCatalogue.version,
  profile: { username, displayName: 'Synthetic browser fixture', bio: 'Local-only test record', avatar: 0 },
  profileComplete: true,
  answers: introCatalogue.questions.map((question) => ({ questionId: question.id, optionId: question.options[0].id })),
  revision: 6,
  introComplete: true,
  summary: { version: introCatalogue.version, answeredCount: 6, tags: [], completedCategoryIds: [], text: 'Synthetic browser fixture.' },
});
const alpha = (index) => `${String.fromCharCode(97 + Math.floor(index / 26))}${String.fromCharCode(97 + (index % 26))}`;
const usernameFor = (index) => `student${alpha(index)}`;
const displayNameFor = (index) => `Browser Student ${index}`;

const authBase = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const fnBase = `http://127.0.0.1:5001/${project}/us-central1`;
const adminApp = initializeApp({ projectId: project }, `discover-connected-${runId}`);
const adminAuth = getAuth(adminApp);
const db = getFirestore(adminApp);
let server;
let browser;
let context;
let page;
let testPort;

function deferred() {
  let resolve;
  const promise = new Promise((done) => { resolve = done; });
  return { promise, resolve };
}

async function availablePort() {
  const probe = createServer();
  await new Promise((resolve, reject) => {
    probe.once('error', reject);
    probe.listen(0, '127.0.0.1', resolve);
  });
  const port = probe.address().port;
  await new Promise((resolve, reject) => probe.close((error) => error ? reject(error) : resolve()));
  return port;
}

function createPreviewServer() {
  const root = path.resolve(__dirname, '../dist');
  const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
  return http.createServer((request, response) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); } catch { response.writeHead(400).end(); return; }
    let file = path.resolve(root, `.${pathname}`);
    if (file !== root && !file.startsWith(`${root}${path.sep}`)) { response.writeHead(403).end(); return; }
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
      if (path.extname(pathname)) { response.writeHead(404).end(); return; }
      file = path.join(root, 'index.html');
    }
    if (!fs.existsSync(file)) { response.writeHead(503).end('Run npm run export:web first.'); return; }
    response.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    fs.createReadStream(file).pipe(response);
  });
}

async function createAccount(account) {
  await adminAuth.createUser({ uid: account.uid, email: account.email, password });
  authUids.push(account.uid);
}

async function seedStudent(uid, username, displayName, status = 'approved') {
  seededUids.push(uid);
  await Promise.all([
    db.doc(`colleges/${collegeId}/members/${uid}`).set({ collegeId, uid, status, role: 'student' }),
    db.doc(`colleges/${collegeId}/studentOnboarding/${uid}`).set(completedSetup(username)),
    db.doc(`colleges/${collegeId}/publicProfiles/${uid}`).set({ username, displayName, bio: 'Synthetic public browser fixture', avatar: 'preset-0' }),
  ]);
}

async function seedFixture() {
  await Promise.all([createAccount(accounts.first), createAccount(accounts.second)]);
  await db.doc(`collegeDirectory/${collegeId}`).set({ collegeId, name: `Browser Test College ${runId.slice(-6)}`, label: collegeLabel, city: 'Local', emailDomain: 'browser.test', active: true });
  await seedStudent(accounts.first.uid, 'browserfixture', 'Browser Fixture Student');
  await seedStudent(accounts.second.uid, 'browsersecond', 'Browser Second Student');

  // Deterministic document IDs make cursor scan boundaries reproducible:
  // page 1 has the viewer + 19 eligible profiles; page 2 has 20 excluded
  // profiles but still a cursor; pages 3 and 4 contain the remaining 22.
  for (let index = 2; index <= 19; index += 1) {
    await seedStudent(uidAt(index), usernameFor(index - 2), displayNameFor(index - 2));
  }
  for (let index = 20; index <= 39; index += 1) {
    await seedStudent(uidAt(index), `hidden${alpha(index - 20)}`, `Excluded Browser Student ${index}`, 'pending');
  }
  for (let index = 40; index <= 61; index += 1) {
    await seedStudent(uidAt(index), usernameFor(index - 22), displayNameFor(index - 22));
  }

  const [directory, membership, onboarding] = await Promise.all([
    db.doc(`collegeDirectory/${collegeId}`).get(),
    db.doc(`colleges/${collegeId}/members/${accounts.first.uid}`).get(),
    db.doc(`colleges/${collegeId}/studentOnboarding/${accounts.first.uid}`).get(),
  ]);
  if (!directory.exists || directory.get('collegeId') !== collegeId || !membership.exists || membership.get('collegeId') !== collegeId || membership.get('status') !== 'approved' || !onboarding.exists || onboarding.get('profile.username') !== 'browserfixture') {
    throw new Error('Synthetic Discover fixture college, membership or onboarding records are inconsistent.');
  }
}

async function cleanupFixture() {
  await Promise.all(seededUids.flatMap((uid) => ['members', 'studentOnboarding', 'publicProfiles'].map((collection) => db.doc(`colleges/${collegeId}/${collection}/${uid}`).delete().catch(() => undefined))));
  await db.doc(`collegeDirectory/${collegeId}`).delete().catch(() => undefined);
  await Promise.all(authUids.map((uid) => adminAuth.deleteUser(uid).catch(() => undefined)));
  await deleteApp(adminApp).catch(() => undefined);
}

async function signIn(account) {
  await expect(page.getByRole('button', { name: 'Sign in with Google', exact: true })).toBeVisible();
  await page.getByLabel('Test account email', { exact: true }).fill(account.email);
  await page.getByLabel('Test account password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Sign in to local emulator', exact: true }).click();
  const collegeHeading = page.getByRole('heading', { name: 'CHOOSE YOUR COLLEGE', exact: true });
  await expect(collegeHeading).toBeVisible();
  const collegeButton = page.getByRole('button', { name: new RegExp(`Apply to ${collegeLabel}`) });
  await expect(collegeButton).toBeVisible();
  await collegeButton.click();
  const routingError = page.getByRole('alert');
  if (await routingError.count()) {
    const message = await routingError.first().innerText();
    if (message.trim()) throw new Error(`College selection failed: ${message}`);
  }
  await expect(page.getByLabel('Profile tab', { exact: true })).toBeVisible();
  await page.getByLabel('Discover tab', { exact: true }).click();
}

async function logout() {
  if (await page.getByLabel('Profile tab', { exact: true }).count()) await page.getByLabel('Profile tab', { exact: true }).click();
  await page.getByRole('button', { name: 'Open profile menu', exact: true }).click();
  await page.getByRole('button', { name: 'Settings and privacy', exact: true }).click();
  await page.getByRole('button', { name: 'Logout', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sign in to local emulator', exact: true })).toBeVisible();
}

function sanitized(text) {
  return text
    .replace(/Bearer\s+[^\s"']+/gi, '[redacted-token]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]');
}

async function visibleUsernames() {
  const cardText = await page.getByTestId('connected-student-card').evaluateAll((nodes) => nodes.map((node) => node.innerText));
  return cardText.map((text) => text.match(/@([a-z]+)/)?.[1]).filter(Boolean);
}

async function postCallable(name, token, data) {
  const response = await fetch(`${fnBase}/${name}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ data }),
  });
  return { status: response.status, body: await response.json() };
}

(async () => {
  const browserErrors = [];
  const listResponses = [];
  const callableTokens = [];
  const firstListFailure = { active: false };
  let trackDiscoverRequests = false;
  let delayedList = null;
  let delayedDetail = null;
  try {
    await seedFixture();
    testPort = await availablePort();
    server = createPreviewServer();
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(testPort, '127.0.0.1', resolve);
    });
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true, args: ['--no-sandbox', '--disable-gpu'] });
    context = await browser.newContext({ viewport: { width: 390, height: 844 } });
    page = await context.newPage();
    page.on('pageerror', (error) => browserErrors.push(sanitized(String(error.message || error))));

    const listPattern = `**/${project}/us-central1/listDiscoverStudents`;
    const detailPattern = `**/${project}/us-central1/getDiscoverStudent`;
    await page.route(listPattern, async (route) => {
      if (!trackDiscoverRequests) return route.continue();
      if (firstListFailure.active) {
        firstListFailure.active = false;
        return route.abort('failed');
      }
      let upstream;
      try { upstream = await route.fetch(); }
      catch { await route.abort('failed').catch(() => undefined); return; }
      const body = await upstream.json();
      const requestData = route.request().postDataJSON()?.data || {};
      const headers = route.request().headers();
      const auth = headers.authorization || '';
      if (/^Bearer\s+\S+/.test(auth)) callableTokens.push(auth.slice(7));
      const result = body.result || {};
      const observation = {
        status: upstream.status(),
        cursor: requestData.cursor || null,
        studentCount: Array.isArray(result.students) ? result.students.length : null,
        nextCursor: result.nextCursor || null,
      };
      listResponses.push(observation);
      if (delayedList) {
        const gate = delayedList;
        delayedList = null;
        gate.captured.resolve(observation);
        await gate.release.promise;
        try { await route.fulfill({ response: upstream }); } catch { /* Browser refresh/logout may cancel the held request. */ }
        gate.completed.resolve();
        return;
      }
      return route.fulfill({ response: upstream });
    });
    await page.route(detailPattern, async (route) => {
      let upstream;
      try { upstream = await route.fetch(); }
      catch { await route.abort('failed').catch(() => undefined); return; }
      if (delayedDetail) {
        const gate = delayedDetail;
        delayedDetail = null;
        gate.captured.resolve(upstream.status());
        await gate.release.promise;
        try { await route.fulfill({ response: upstream }); } catch { /* Back navigation may cancel the held request. */ }
        gate.completed.resolve();
        return;
      }
      return route.fulfill({ response: upstream });
    });

    await page.goto(`http://127.0.0.1:${testPort}`, { waitUntil: 'domcontentloaded' });
    await signIn(accounts.first);
    // Force a fresh list call after the initial screen mounts so the injected
    // one-shot failure is guaranteed to precede the retry request.
    trackDiscoverRequests = true;
    firstListFailure.active = true;
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('button', { name: 'Retry', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Retry', exact: true }).click();
    await expect(page.getByText('19 LOADED STUDENTS', { exact: true })).toBeVisible();
    expect(firstListFailure.active).toBe(false);
    expect(listResponses.at(-1)).toMatchObject({ status: 200, cursor: null, studentCount: 19, nextCursor: uidAt(19) });
    let responseCount = listResponses.length;

    const search = page.getByRole('textbox', { name: 'Search loaded students' });
    await search.fill('unlikely-no-match');
    await expect(page.getByText('No loaded students match that search.')).toBeVisible();
    await search.fill('');

    // The second scan page contains only ineligible profiles. It must return
    // zero cards and a new cursor, leaving Load more available for page three.
    await page.getByRole('button', { name: 'Load more', exact: true }).click();
    await expect.poll(() => listResponses.length).toBe(++responseCount);
    await expect.poll(() => page.getByTestId('connected-student-card').count()).toBe(19);
    expect(listResponses.at(-1)).toMatchObject({ status: 200, cursor: uidAt(19), studentCount: 0, nextCursor: uidAt(39) });
    await expect(page.getByRole('button', { name: 'Load more', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Load more', exact: true }).click();
    await expect.poll(() => listResponses.length).toBe(++responseCount);
    await expect(page.getByTestId('connected-student-card')).toHaveCount(39);
    expect(listResponses.at(-1)).toMatchObject({ status: 200, cursor: uidAt(39), studentCount: 20, nextCursor: uidAt(59) });
    await page.getByRole('button', { name: 'Load more', exact: true }).click();
    await expect.poll(() => listResponses.length).toBe(++responseCount);
    await expect(page.getByTestId('connected-student-card')).toHaveCount(41);
    expect(listResponses.at(-1)).toMatchObject({ status: 200, cursor: uidAt(59), studentCount: 2, nextCursor: null });
    const expectedFirstAccount = ['browsersecond', ...Array.from({ length: 40 }, (_, index) => usernameFor(index))];
    expect(await visibleUsernames()).toEqual(expectedFirstAccount);
    expect(new Set(await visibleUsernames()).size).toBe(expectedFirstAccount.length);

    const detailName = displayNameFor(5);
    await page.getByRole('button', { name: `View ${detailName}'s profile`, exact: true }).click();
    await expect(page.getByText(/Only public profile fields are shown here\. Chat, matching scores and private answers are unavailable\./)).toBeVisible();
    const detailAxe = await new AxeBuilder({ page }).analyze();
    expect(detailAxe.violations, JSON.stringify(detailAxe.violations)).toEqual([]);
    await page.goBack();
    await expect(search).toBeVisible();

    // A fetched detail response is held until after Back. The result must not
    // re-open or paint the now-unfocused detail route when it is released.
    const detailGate = { captured: deferred(), release: deferred(), completed: deferred() };
    delayedDetail = detailGate;
    await page.getByRole('button', { name: `View ${detailName}'s profile`, exact: true }).click();
    expect(await detailGate.captured.promise).toBe(200);
    await page.goBack();
    await expect(search).toBeVisible();
    detailGate.release.resolve();
    await detailGate.completed.promise;
    await expect(page.getByText(/Only public profile fields are shown here/)).toHaveCount(0);
    expect(page.url()).toContain('/discover');

    // Hold a successful old list response, update its server record, then
    // refocus Discover for a newer response. Releasing the older response must
    // not restore stale profile data.
    const listGate = { captured: deferred(), release: deferred(), completed: deferred() };
    delayedList = listGate;
    await page.getByLabel('Profile tab', { exact: true }).click();
    await page.getByLabel('Discover tab', { exact: true }).click();
    await listGate.captured.promise;
    await db.doc(`colleges/${collegeId}/publicProfiles/${uidAt(7)}`).update({ displayName: 'Updated Browser Student 5' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByLabel('Profile tab', { exact: true })).toBeVisible();
    await expect(page.getByLabel('Discover tab', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: "View Updated Browser Student 5's profile", exact: true })).toBeVisible();
    listGate.release.resolve();
    await listGate.completed.promise;
    await expect(page.getByRole('button', { name: "View Updated Browser Student 5's profile", exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: `View ${detailName}'s profile`, exact: true })).toHaveCount(0);
    const listAxe = await new AxeBuilder({ page }).analyze();
    expect(listAxe.violations, JSON.stringify(listAxe.violations)).toEqual([]);

    // Start another held response as account one, then logout and enter account
    // two. Its own public card must be excluded while account one's profile is
    // visible; releasing account one's response cannot overwrite account two.
    const accountGate = { captured: deferred(), release: deferred(), completed: deferred() };
    delayedList = accountGate;
    await page.getByLabel('Profile tab', { exact: true }).click();
    await page.getByLabel('Discover tab', { exact: true }).click();
    await accountGate.captured.promise;
    await logout();
    await signIn(accounts.second);
    await expect(page.getByText('19 LOADED STUDENTS', { exact: true })).toBeVisible();
    await expect(page.getByText('@browserfixture', { exact: true })).toBeVisible();
    await expect(page.getByText('@browsersecond', { exact: true })).toHaveCount(0);
    accountGate.release.resolve();
    await accountGate.completed.promise;
    await expect(page.getByText('@browserfixture', { exact: true })).toBeVisible();
    await expect(page.getByText('@browsersecond', { exact: true })).toHaveCount(0);
    const secondAccountToken = callableTokens.at(-1);
    expect(secondAccountToken).toBeTruthy();

    // Delete only this test account's server-issued membership. The listener
    // must close the student shell, while callable list and detail requests
    // using its still-valid Auth token must both be denied by the backend.
    await db.doc(`colleges/${collegeId}/members/${accounts.second.uid}`).delete();
    await expect(page.getByRole('heading', { name: 'CHOOSE YOUR COLLEGE', exact: true })).toBeVisible();
    await expect(page.getByLabel('Profile tab', { exact: true })).toHaveCount(0);
    const deniedList = await postCallable('listDiscoverStudents', secondAccountToken, { collegeId });
    expect(deniedList.status).toBe(403);
    expect(deniedList.body.error.status).toBe('PERMISSION_DENIED');
    const deniedDetail = await postCallable('getDiscoverStudent', secondAccountToken, { collegeId, studentUid: uidAt(2) });
    expect(deniedDetail.status).toBe(403);
    expect(deniedDetail.body.error.status).toBe('PERMISSION_DENIED');
    expect(browserErrors).toEqual([]);
    console.log('Connected Discover browser scenarios passed: 41 eligible profiles across cursored pages, cursor-bearing empty page, Retry, detail/list Axe, stale detail/list response guards, account switch/logout reset, and membership revocation denial.');
  } catch (error) {
    if (page) {
      const safeText = sanitized(await page.locator('body').innerText().catch(() => '')).slice(0, 2500);
      const diagnostics = { url: page.url().split('?')[0], text: safeText, browserErrors };
      console.error(JSON.stringify(diagnostics));
      await page.screenshot({ path: path.join(tmpdir(), `vibecheck-discover-${runId}.png`), fullPage: true }).catch(() => undefined);
    }
    throw error;
  } finally {
    if (delayedList) delayedList.release.resolve();
    if (delayedDetail) delayedDetail.release.resolve();
    if (context) await context.close().catch(() => undefined);
    if (browser) await browser.close().catch(() => undefined);
    if (server?.listening) await new Promise((resolve) => server.close(resolve));
    await cleanupFixture();
  }
})().catch((error) => { console.error(sanitized(error.stack || error.message)); process.exitCode = 1; });
