const { chromium, expect } = require('@playwright/test');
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
const intro = require('../src/features/onboarding/data/intro-vibe.json');

const project = 'demo-vibecheck-local';
if (process.env.GCLOUD_PROJECT !== project || process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080' || process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099') throw new Error('Tribe browser tests require Auth, Firestore and Functions on demo-vibecheck-local localhost.');
if (!process.env.CHROMIUM_PATH) throw new Error('Set CHROMIUM_PATH to the installed Google Chrome executable.');
const runId = `${Date.now().toString(36)}${randomBytes(5).toString('hex')}`;
const userTag = runId.replace(/[0-9]/g, (digit) => String.fromCharCode(97 + Number(digit)));
const collegeId = `tribe-browser-${runId}`;
const collegeLabel = `TRIBE TEST ${runId.slice(-5)}`;
const password = 'TribeBrowser-2026!';
const accounts = {
  owner: { uid: `tribe-browser-${runId}-owner`, email: `owner-${runId}@example.test`, username: `tribe${userTag}`.slice(0, 20), name: 'Tribe Owner' },
  guest: { uid: `tribe-browser-${runId}-guest`, email: `guest-${runId}@example.test`, username: `guest${userTag}`.slice(0, 20), name: 'Tribe Guest' },
};
const app = initializeApp({ projectId: project }, `tribe-browser-${runId}`);
const adminAuth = getAuth(app);
const db = getFirestore(app);
const callableBase = `http://127.0.0.1:5001/${project}/us-central1`;
const authBase = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const paths = new Set();
const tribeIds = new Set();
const contexts = [];
const localNetwork = [];
const consoleErrors = [];
let browser;
let server;
let port;
let failListOnce = false;
let failCreateOnce = false;
let injected = 0;

function sanitize(value) { return String(value || '').replace(/Bearer\s+[^\s"']+/gi, '[redacted-token]').replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]'); }
async function freePort() {
  const socket = createServer();
  await new Promise((resolve, reject) => { socket.once('error', reject); socket.listen(0, '127.0.0.1', resolve); });
  const value = socket.address().port;
  await new Promise((resolve, reject) => socket.close((error) => error ? reject(error) : resolve()));
  return value;
}
function serveExport() {
  const root = path.resolve(__dirname, '../dist');
  return http.createServer((request, response) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); } catch { response.writeHead(400).end(); return; }
    let file = path.resolve(root, `.${pathname}`);
    if (!file.startsWith(root)) { response.writeHead(403).end(); return; }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
    if (!fs.existsSync(file)) { response.writeHead(503).end('Run npm run export:web first.'); return; }
    const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf' };
    response.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(response);
  });
}
async function callable(name, account, data) {
  const login = await fetch(`${authBase}/accounts:signInWithPassword?key=demo-local-api-key`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: account.email, password, returnSecureToken: true }), signal: AbortSignal.timeout(12000),
  });
  const session = await login.json();
  if (!login.ok || !session.idToken) throw new Error('Synthetic fixture could not authenticate to Auth emulator.');
  const response = await fetch(`${callableBase}/${name}`, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${session.idToken}` },
    body: JSON.stringify({ data }), signal: AbortSignal.timeout(90000),
  });
  const body = await response.json();
  if (!response.ok || body.error) throw new Error(`${name} failed (${body.error?.status || response.status}).`);
  return body.result;
}
async function seedAccount(account, avatar) {
  await adminAuth.createUser({ uid: account.uid, email: account.email, password });
  const member = `colleges/${collegeId}/members/${account.uid}`;
  const setup = `colleges/${collegeId}/studentOnboarding/${account.uid}`;
  const profile = `colleges/${collegeId}/publicProfiles/${account.uid}`;
  paths.add(member); paths.add(setup); paths.add(profile); paths.add(`usernames/${account.username}`);
  await db.doc(member).create({ uid: account.uid, collegeId, status: 'approved', role: 'student' });
  await callable('saveStudentProfile', account, { collegeId, username: account.username, displayName: account.name, bio: 'Synthetic Tribe browser student.', avatar });
  let revision = 0;
  for (const question of intro.questions) await callable('saveIntroVibeAnswer', account, { collegeId, version: intro.version, questionId: question.id, optionId: question.options[0].id, expectedRevision: revision++ });
  await callable('completeIntroVibe', account, { collegeId, version: intro.version });
  const [m, o, p] = await Promise.all([db.doc(member).get(), db.doc(setup).get(), db.doc(profile).get()]);
  if (m.get('collegeId') !== collegeId || m.get('status') !== 'approved' || m.get('role') !== 'student' || !o.get('profileComplete') || !o.get('introComplete') || o.get('answers')?.length !== 6 || p.get('username') !== account.username) throw new Error('Trusted browser fixtures do not match approved membership and completed onboarding.');
}
async function seed() {
  const directory = `collegeDirectory/${collegeId}`; paths.add(directory);
  await db.doc(directory).create({ collegeId, name: collegeLabel, label: collegeLabel, city: 'Local emulator', emailDomain: 'tribe.demo.test', active: true });
  await seedAccount(accounts.owner, 1);
  await seedAccount(accounts.guest, 2);
  const trustedDirectory = await callable('listCollegeDirectory', accounts.owner, {});
  if (!trustedDirectory.colleges?.some((row) => row.id === collegeId && row.label === collegeLabel)) throw new Error('Trusted directory callable did not return the synthetic Tribe college fixture.');
  console.log('Synthetic owner/guest fixtures validated; authenticated trusted directory request succeeded.');
}
async function signIn(page, account) {
  await page.goto(`http://127.0.0.1:${port}/`);
  await expect(page.getByRole('button', { name: 'Sign in with Google', exact: true })).toBeVisible();
  await page.getByLabel('Test account email', { exact: true }).fill(account.email);
  await page.getByLabel('Test account password', { exact: true }).fill(password);
  const login = page.waitForResponse((r) => r.url().includes('/accounts:signInWithPassword'));
  const directoryCall = page.waitForResponse((r) => r.url().includes('/listCollegeDirectory'), { timeout: 60000 })
    .then((response) => ({ response }), (error) => ({ error }));
  await page.getByRole('button', { name: 'Sign in to local emulator', exact: true }).click();
  expect((await login).status()).toBe(200);
  await expect(page.getByRole('heading', { name: 'CHOOSE YOUR COLLEGE', exact: true })).toBeVisible();
  const collegeButton = page.getByRole('button', { name: `Apply to ${collegeLabel}`, exact: true });
  try {
    await expect(collegeButton).toBeVisible({ timeout: 30000 });
  } catch (error) {
    const [call, visible, alert] = await Promise.all([
      directoryCall,
      page.locator('body').innerText().catch(() => ''),
      page.getByRole('alert').first().innerText().catch(() => ''),
    ]);
    const detail = call.error ? 'the callable did not settle' : `the callable returned HTTP ${call.response.status()}`;
    throw new Error(`Trusted college directory routing failed: ${detail}; alert=${sanitize(alert)}; screen=${sanitize(visible).slice(0, 700)}; ${error.message}`);
  }
  await collegeButton.click();
  const { response: result, error: directoryError } = await directoryCall;
  if (directoryError) throw new Error(`Trusted directory response was not observed: ${sanitize(directoryError.message)}`);
  expect(result.status(), 'trusted directory response').toBe(200);
  const alert = page.getByRole('alert');
  if (await alert.count()) { const message = sanitize(await alert.first().innerText()); if (message.trim()) throw new Error(`College membership route failed: ${message}`); }
  const selectionStarted = Date.now();
  try {
    await expect(page.getByLabel('Profile tab', { exact: true })).toBeVisible({ timeout: 15000 });
  } catch (error) {
    const [visible, alerts, disabled] = await Promise.all([
      page.locator('body').innerText().catch(() => ''),
      page.getByRole('alert').allInnerTexts().catch(() => []),
      collegeButton.isDisabled().catch(() => null),
    ]);
    throw new Error(`College selection did not reach the protected student tabs: busyControl=${disabled}; alerts=${sanitize(alerts.join(' | '))}; screen=${sanitize(visible).slice(0, 900)}; localNetwork=${JSON.stringify(localNetwork.slice(-20))}; consoleErrors=${JSON.stringify(consoleErrors.slice(-10))}; ${error.message}`);
  }
  console.log(`Server-confirmed membership routed to student tabs in ${Date.now() - selectionStarted}ms.`);
}
async function logout(page) {
  if (await page.getByLabel('Profile tab', { exact: true }).count()) await page.getByLabel('Profile tab', { exact: true }).click();
  await page.getByRole('button', { name: 'Open profile menu', exact: true }).click();
  await page.getByRole('button', { name: 'Settings and privacy', exact: true }).click();
  await page.getByRole('button', { name: 'Logout', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sign in to local emulator', exact: true })).toBeVisible();
}
async function axe(page, label) {
  const report = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(report.violations.map((issue) => ({ id: issue.id, impact: issue.impact, nodes: issue.nodes.length })), `Axe ${label}`).toEqual([]);
}
async function clickCallable(page, label, name) {
  const call = page.waitForResponse((r) => r.url().includes(`/${name}`), { timeout: 90000 })
    .then((response) => ({ response }), (error) => ({ error }));
  await page.getByRole('button', { name: label, exact: true }).click();
  const outcome = await call;
  if (outcome.error) throw new Error(`${name} did not produce a local HTTP response: ${sanitize(outcome.error.message)}; network=${JSON.stringify(localNetwork.slice(-20))}`);
  const result = outcome.response;
  expect(result.status(), `${name} response`).toBe(200);
  return result.json();
}
async function cleanup() {
  for (const id of tribeIds) {
    const members = await db.collection(`${tribePath(id)}/members`).get().catch(() => null);
    if (members) for (const row of members.docs) paths.add(row.ref.path);
    paths.add(tribePath(id));
  }
  for (const pathName of paths) await db.doc(pathName).delete().catch(() => undefined);
  await Promise.all(Object.values(accounts).map((account) => fetch(`http://127.0.0.1:9099/emulator/v1/projects/${project}/accounts/${account.uid}`, { method: 'DELETE', signal: AbortSignal.timeout(5000) }).catch(() => undefined)));
  for (const context of contexts) await context.close().catch(() => undefined);
  if (browser) await browser.close().catch(() => undefined);
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
  await deleteApp(app).catch(() => undefined);
}

(async () => {
  const errors = [];
  try {
    const bundleRoot = path.resolve(__dirname, '../dist/_expo/static/js/web');
    const bundleName = fs.readdirSync(bundleRoot).find((name) => name.endsWith('.js'));
    const bundle = bundleName ? fs.readFileSync(path.join(bundleRoot, bundleName), 'utf8') : '';
    if (!bundle.includes(project) || !bundle.includes('127.0.0.1') || bundle.includes('vibecheck-dev-1404') || bundle.includes('192.168.')) throw new Error('Export must target demo-vibecheck-local localhost and contain no cloud or phone-LAN configuration.');
    await seed();
    port = await freePort(); server = serveExport();
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true, args: ['--no-sandbox', '--disable-gpu'] });
    const ownerContext = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const guestContext = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    contexts.push(ownerContext, guestContext);
    const owner = await ownerContext.newPage(); const guest = await guestContext.newPage();
    for (const page of [owner, guest]) {
      page.on('pageerror', (error) => errors.push(sanitize(error.message)));
      page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(sanitize(message.text()).slice(0, 500)); });
      page.on('response', (response) => {
        const url = new URL(response.url());
        if (url.hostname === '127.0.0.1' && [8080, 5001, 9099].includes(Number(url.port))) localNetwork.push(`${url.port}${url.pathname} HTTP ${response.status()}`);
      });
      page.on('request', (request) => {
        const url = new URL(request.url());
        if (url.hostname === '127.0.0.1' && [8080, 5001, 9099].includes(Number(url.port))) localNetwork.push(`${url.port}${url.pathname} request`);
      });
      page.on('requestfailed', (request) => {
        const url = new URL(request.url());
        if (url.hostname === '127.0.0.1' && [8080, 5001, 9099].includes(Number(url.port))) localNetwork.push(`${url.port}${url.pathname} failed ${sanitize(request.failure()?.errorText)}`);
      });
    }
    await owner.route(`**/${project}/us-central1/listTribes`, async (route) => { if (failListOnce) { failListOnce = false; injected += 1; console.log('Injected one listTribes transport failure.'); await route.abort('failed'); } else await route.continue(); });
    await owner.route(`**/${project}/us-central1/createTribe`, async (route) => { if (failCreateOnce) { failCreateOnce = false; injected += 1; await route.abort('failed'); } else await route.continue(); });

    console.log('Starting owner browser sign-in and trusted college selection.');
    await signIn(owner, accounts.owner);
    console.log('Owner reached the protected student shell.');
    failListOnce = true;
    await owner.getByLabel('Tribes tab', { exact: true }).click();
    await expect(owner.getByRole('button', { name: 'Retry Tribes', exact: true })).toBeVisible();
    await clickCallable(owner, 'Retry Tribes', 'listTribes');
    await expect(owner.getByText('No Tribes here yet.', { exact: true })).toBeVisible();
    await axe(owner, 'empty connected Tribe list');
    await owner.getByRole('button', { name: 'Create a Tribe', exact: true }).click();
    await owner.getByLabel('Tribe name', { exact: true }).fill(`Study Circle ${runId.slice(-5)}`);
    await owner.getByLabel('Tribe description', { exact: true }).fill('A quiet place for exam prep and study partners.');
    failCreateOnce = true;
    await owner.getByRole('button', { name: 'Create Tribe', exact: true }).click();
    await expect(owner.getByRole('alert')).toBeVisible();
    const createdResponsePromise = owner.waitForResponse((r) => r.url().includes('/createTribe') && r.status() === 200);
    await owner.getByRole('button', { name: 'Retry create Tribe', exact: true }).click();
    const createdResponse = await createdResponsePromise;
    const createdBody = await createdResponse.json();
    const tribeId = createdBody.result?.tribe?.id;
    expect(tribeId).toMatch(/^t_[a-f0-9]{64}$/); tribeIds.add(tribeId);
    expect((await db.doc(tribePath(tribeId)).get()).get('ownerUid')).toBe(accounts.owner.uid);
    expect((await db.doc(`${tribePath(tribeId)}/members/${accounts.owner.uid}`).get()).get('role')).toBe('owner');
    await owner.getByRole('button', { name: 'Open your Tribe', exact: true }).click();
    const name = `Study Circle ${runId.slice(-5)}`;
    await expect(owner.getByRole('heading', { name: name.toUpperCase(), exact: true })).toBeVisible();
    await expect(owner.getByText('CONVERSATIONS UNAVAILABLE', { exact: true })).toBeVisible();
    const activeMain = owner.getByRole('main').last();
    await expect(activeMain.getByText(/Anyone up for a local weekend walk|Movie night vote|Recursion study circle/i)).toHaveCount(0);
    await axe(owner, 'owner Tribe detail');

    await signIn(guest, accounts.guest);
    await guest.getByLabel('Tribes tab', { exact: true }).click();
    await expect(guest.getByRole('button', { name: `Open ${name} Tribe`, exact: true })).toBeVisible();
    await guest.getByRole('button', { name: `Open ${name} Tribe`, exact: true }).click();
    await expect(guest.getByRole('button', { name: 'Join this Tribe', exact: true })).toBeVisible();
    const joinResponse = await clickCallable(guest, 'Join this Tribe', 'joinTribe');
    expect(joinResponse.result?.duplicate).toBe(false);
    await expect(guest.getByText('2 ELIGIBLE MEMBERS', { exact: true })).toBeVisible();
    await guest.reload({ waitUntil: 'domcontentloaded' });
    await expect(guest.getByRole('button', { name: 'Leave this Tribe', exact: true })).toBeVisible();
    await axe(guest, 'joined Tribe detail after refresh');

    // Switch the already-populated owner context to the guest account. The
    // student navigation and role-specific controls must not retain owner data.
    await logout(owner);
    await signIn(owner, accounts.guest);
    await owner.getByLabel('Tribes tab', { exact: true }).click();
    await owner.getByRole('button', { name: 'Show my joined Tribes', exact: true }).click();
    await expect(owner.getByRole('button', { name: `Open ${name} Tribe`, exact: true })).toBeVisible();
    await owner.getByRole('button', { name: `Open ${name} Tribe`, exact: true }).click();
    await expect(owner.getByRole('button', { name: 'Leave this Tribe', exact: true })).toBeVisible();
    await expect(owner.getByRole('button', { name: 'Archive this Tribe', exact: true })).toHaveCount(0);
    await axe(owner, 'guest detail after account switch');
    await logout(owner);
    await signIn(owner, accounts.owner);
    await owner.getByLabel('Tribes tab', { exact: true }).click();
    await owner.getByRole('button', { name: `Open ${name} Tribe`, exact: true }).click();
    await expect(owner.getByRole('button', { name: 'Archive this Tribe', exact: true })).toBeVisible();

    await guest.getByRole('button', { name: 'Leave this Tribe', exact: true }).click();
    await expect(guest.getByRole('heading', { name: 'Leave this Tribe?', exact: true })).toBeVisible();
    await guest.getByRole('button', { name: 'Confirm leave', exact: true }).click();
    await expect(guest.getByRole('button', { name: 'Join this Tribe', exact: true })).toBeVisible();
    expect((await db.doc(`${tribePath(tribeId)}/members/${accounts.guest.uid}`).get()).exists).toBe(false);

    await owner.getByRole('button', { name: 'Archive this Tribe', exact: true }).click();
    await expect(owner.getByRole('heading', { name: 'Archive this Tribe?', exact: true })).toBeVisible();
    await owner.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(owner.getByRole('button', { name: 'Archive this Tribe', exact: true })).toBeVisible();
    await owner.getByRole('button', { name: 'Archive this Tribe', exact: true }).click();
    const archiveResponse = await clickCallable(owner, 'Confirm archive', 'archiveTribe');
    expect(archiveResponse.result?.archived).toBe(true);
    await expect(owner.getByText(/ARCHIVED/)).toBeVisible();
    await expect(owner.getByRole('button', { name: 'Archive this Tribe', exact: true })).toHaveCount(0);
    await owner.getByRole('main').last().getByLabel('Go back', { exact: true }).click();
    await expect(owner.getByRole('button', { name: `Open ${name} Tribe`, exact: true })).toHaveCount(0);

    // A syntactically valid direct link to an unknown Tribe remains inside
    // the authenticated student shell and produces a neutral unavailable state.
    await owner.goto(`http://127.0.0.1:${port}/student/tribes/tribe-detail?id=t_${'f'.repeat(64)}`);
    await expect(owner.getByRole('main').last().getByText(/This Tribe is unavailable/i)).toBeVisible();
    expect(errors).toEqual([]);
    expect(injected).toBe(2, 'both injected list and create failures were consumed before Retry');
    console.log('Connected Tribe browser journey passed: account gating, failed list/create then Retry, create and atomic owner membership, second-account browse/join, refresh restoration, logout/account switch isolation, leave, owner archive confirmation/cancel, direct-link denial, no sample conversations, and Axe list/detail scans.');
  } catch (error) {
    const page = contexts.flatMap((context) => context.pages())[0];
    if (page) {
      const visible = sanitize(await page.locator('body').innerText().catch(() => '')).slice(0, 1500);
      console.error(JSON.stringify({ url: page.url().split('?')[0], visible, browserErrors: errors, consoleErrors: consoleErrors.slice(-10), localNetwork: localNetwork.slice(-20) }));
      await page.screenshot({ path: path.join(tmpdir(), `vibecheck-tribes-${runId}.png`), fullPage: true }).catch(() => undefined);
    }
    throw error;
  } finally { await cleanup(); }
})().catch((error) => { console.error(sanitize(error.stack || error.message)); process.exitCode = 1; });

function tribePath(id) { return `colleges/${collegeId}/tribes/${id}`; }
