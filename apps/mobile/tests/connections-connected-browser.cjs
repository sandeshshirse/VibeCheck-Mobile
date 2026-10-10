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
const catalogue = require('../src/features/onboarding/data/intro-vibe.json');

const project = 'demo-vibecheck-local';
if (process.env.GCLOUD_PROJECT !== project || process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080' || process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099') {
  throw new Error('Set GCLOUD_PROJECT and emulator hosts to demo-vibecheck-local before running this harness.');
}
if (!process.env.CHROMIUM_PATH) throw new Error('Set CHROMIUM_PATH to installed Google Chrome.');
const runId = `${Date.now().toString(36)}${randomBytes(5).toString('hex')}`;
const usernameId = runId.replace(/[0-9]/g, (digit) => String.fromCharCode(97 + Number(digit)));
const collegeId = `connection-browser-${runId}`;
const password = 'ConnectionBrowser-2026!';
const accounts = {
  alice: { uid: `connection-${runId}-alice`, email: `alice-${runId}@example.test`, username: `alice${usernameId.slice(0, 8)}`.slice(0, 20), name: 'Connection Alice' },
  blair: { uid: `connection-${runId}-blair`, email: `blair-${runId}@example.test`, username: `blair${usernameId.slice(0, 8)}`.slice(0, 20), name: 'Connection Blair' },
};
const intro = {
  version: catalogue.version,
  profileComplete: true,
  profile: { username: accounts.alice.username, displayName: 'Synthetic', bio: 'Local only', avatar: 0 },
  answers: catalogue.questions.map((question) => ({ questionId: question.id, optionId: question.options[0].id })),
  revision: 6,
  introComplete: true,
  summary: { version: catalogue.version, answeredCount: 6, tags: [], completedCategoryIds: [], text: 'Synthetic test setup.' },
};
const app = initializeApp({ projectId: project }, `connection-browser-${runId}`);
const adminAuth = getAuth(app);
const db = getFirestore(app);
const fixturePaths = new Set();
let browser;
let contexts = [];
let server;
let testPort;
let failNextList = false;
let injectedFailures = 0;
let observedListCalls = 0;

function sanitize(value) {
  return String(value || '').replace(/Bearer\s+[^\s"']+/gi, '[redacted-token]').replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]');
}

async function makePort() {
  const socket = createServer();
  await new Promise((resolve, reject) => { socket.once('error', reject); socket.listen(0, '127.0.0.1', resolve); });
  const port = socket.address().port;
  await new Promise((resolve, reject) => socket.close((error) => error ? reject(error) : resolve()));
  return port;
}

function previewServer() {
  const root = path.resolve(__dirname, '../dist');
  return http.createServer((request, response) => {
    let requested;
    try { requested = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
    catch { response.writeHead(400).end(); return; }
    let file = path.resolve(root, `.${requested}`);
    if (!file.startsWith(root)) { response.writeHead(403).end(); return; }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
    if (!fs.existsSync(file)) { response.writeHead(503).end('Run npm run export:web first.'); return; }
    const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf' };
    response.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(response);
  });
}

async function seedAccount(account) {
  await adminAuth.createUser({ uid: account.uid, email: account.email, password });
  const paths = [
    `colleges/${collegeId}/members/${account.uid}`,
    `colleges/${collegeId}/studentOnboarding/${account.uid}`,
    `colleges/${collegeId}/publicProfiles/${account.uid}`,
  ];
  paths.forEach((item) => fixturePaths.add(item));
  await Promise.all([
    db.doc(paths[0]).set({ collegeId, uid: account.uid, role: 'student', status: 'approved' }),
    db.doc(paths[1]).set({ ...intro, profile: { ...intro.profile, username: account.username, displayName: account.name } }),
    db.doc(paths[2]).set({ username: account.username, displayName: account.name, bio: 'Synthetic connection browser fixture', avatar: 'preset-1', sharedTraits: [] }),
  ]);
}

async function seedFixture() {
  const directory = `collegeDirectory/${collegeId}`;
  fixturePaths.add(directory);
  await db.doc(directory).set({ collegeId, name: 'Connection Browser Test College', label: 'CONNECTION TEST', city: 'Local', emailDomain: 'connection.test', active: true });
  await seedAccount(accounts.alice);
  await seedAccount(accounts.blair);
  const savedDirectory = await db.doc(directory).get();
  if (!savedDirectory.exists || savedDirectory.id !== collegeId || savedDirectory.get('collegeId') !== collegeId || savedDirectory.get('active') !== true) {
    throw new Error('Connection browser directory ID does not match the seeded college records.');
  }
  for (const [account, identity] of [[accounts.alice, accounts.alice], [accounts.blair, accounts.blair]]) {
    const [member, onboarding, profile] = await Promise.all([
      db.doc(`colleges/${collegeId}/members/${account.uid}`).get(),
      db.doc(`colleges/${collegeId}/studentOnboarding/${account.uid}`).get(),
      db.doc(`colleges/${collegeId}/publicProfiles/${account.uid}`).get(),
    ]);
    if (!member.exists || member.get('collegeId') !== collegeId || member.get('status') !== 'approved' || member.get('role') !== 'student' ||
        !onboarding.exists || onboarding.get('profileComplete') !== true || onboarding.get('introComplete') !== true || onboarding.get('profile.username') !== identity.username || onboarding.get('version') !== catalogue.version || !Array.isArray(onboarding.get('answers')) || onboarding.get('answers').length !== 6 || onboarding.get('revision') !== 6 || !profile.exists || profile.get('username') !== identity.username) {
      throw new Error('Connection browser fixture did not reach approved, completed setup in the trusted college.');
    }
  }
}

function pairPath() {
  const participants = [accounts.alice.uid, accounts.blair.uid].sort();
  const { createHash } = require('node:crypto');
  const id = createHash('sha256').update(`${collegeId}\0${participants[0]}\0${participants[1]}`).digest('hex');
  return `colleges/${collegeId}/connections/${id}`;
}

async function cleanup() {
  fixturePaths.add(pairPath());
  await Promise.all([...fixturePaths].map((pathName) => db.doc(pathName).delete().catch(() => undefined)));
  await Promise.all(Object.values(accounts).map((account) => adminAuth.deleteUser(account.uid).catch(() => undefined)));
  for (const context of contexts) await context.close().catch(() => undefined);
  if (browser) await browser.close().catch(() => undefined);
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
  await deleteApp(app).catch(() => undefined);
}

async function signIn(page, account) {
  await page.goto(`http://127.0.0.1:${testPort}/`);
  await expect(page.getByRole('button', { name: 'Sign in with Google', exact: true })).toBeVisible();
  await page.getByLabel('Test account email', { exact: true }).fill(account.email);
  await page.getByLabel('Test account password', { exact: true }).fill(password);
  const directoryResponse = page.waitForResponse((response) => response.url().includes('/listCollegeDirectory'));
  await page.getByRole('button', { name: 'Sign in to local emulator', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'CHOOSE YOUR COLLEGE', exact: true })).toBeVisible();
  const directoryResult = await directoryResponse;
  expect(directoryResult.status(), 'trusted college directory callable status').toBe(200);
  await expect(page.getByRole('button', { name: /Apply to CONNECTION TEST/i })).toBeVisible();
  await page.getByRole('button', { name: /Apply to CONNECTION TEST/i }).click();
  const error = page.getByRole('alert');
  if (await error.count()) {
    const message = await error.first().innerText();
    if (message.trim()) throw new Error(`College selection failed: ${sanitize(message)}`);
  }
  await expect(page.getByLabel('Profile tab', { exact: true })).toBeVisible();
  const discoverResponse = page.waitForResponse((response) => response.url().includes('/listDiscoverStudents'));
  await page.getByLabel('Discover tab', { exact: true }).click();
  const discoverResult = await discoverResponse;
  expect(discoverResult.status(), 'Discover list callable status').toBe(200);
  const other = account === accounts.alice ? accounts.blair : accounts.alice;
  await expect(page.getByRole('button', { name: `View ${other.name}'s profile`, exact: true })).toBeVisible();
}

async function logout(page) {
  if (await page.getByLabel('Profile tab', { exact: true }).count()) await page.getByLabel('Profile tab', { exact: true }).click();
  await page.getByRole('button', { name: 'Open profile menu', exact: true }).click();
  await page.getByRole('button', { name: 'Settings and privacy', exact: true }).click();
  await page.getByRole('button', { name: 'Logout', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sign in to local emulator', exact: true })).toBeVisible();
}

async function requests(page, view, expectedUid) {
  await page.getByLabel('Discover tab', { exact: true }).click();
  const listResult = expectedUid ? page.waitForResponse((response) => response.url().includes('/listConnections')) : null;
  await page.getByRole('button', { name: 'View connection requests', exact: true }).click();
  if (listResult) {
    const response = await listResult;
    expect(response.status(), 'listConnections callable status').toBe(200);
    const body = await response.json();
    expect(body.result?.relationships?.some((item) => item.otherUid === expectedUid), 'server relationship after refresh').toBe(true);
  }
  if (view === 'sent') await page.getByRole('button', { name: 'Sent requests', exact: true }).click();
}

async function clickCallable(page, label, functionName) {
  const result = page.waitForResponse((response) => response.url().includes(`/${functionName}`));
  await page.getByRole('button', { name: label, exact: true }).click();
  const response = await result;
  expect(response.status(), `${functionName} callable status`).toBe(200);
}

async function axe(page, label) {
  const report = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(report.violations.map((item) => ({ id: item.id, impact: item.impact, nodes: item.nodes.length })), `Axe ${label}`).toEqual([]);
}

(async () => {
  const errors = [];
  try {
    const bundlesPath = path.resolve(__dirname, '../dist/_expo/static/js/web');
    const bundleFile = fs.readdirSync(bundlesPath).find((file) => file.endsWith('.js'));
    const bundle = bundleFile ? fs.readFileSync(path.join(bundlesPath, bundleFile), 'utf8') : '';
    if (!bundle.includes(project) || !bundle.includes('127.0.0.1') || bundle.includes('vibecheck-dev-1404') || bundle.includes('192.168.')) throw new Error('The exported app must explicitly target demo-vibecheck-local on localhost and exclude cloud or phone-LAN configuration.');
    await seedFixture();
    testPort = await makePort();
    server = previewServer();
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(testPort, '127.0.0.1', resolve); });
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true, args: ['--no-sandbox', '--disable-gpu'] });
    const contextAlice = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const contextBlair = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    contexts = [contextAlice, contextBlair];
    const alice = await contextAlice.newPage();
    const blair = await contextBlair.newPage();
    for (const page of [alice, blair]) page.on('pageerror', (error) => errors.push(sanitize(error.message)));

    // Inject one failure only after Blair reaches the request screen; Retry must
    // then perform the real callable and display the pending request.
    await blair.route(`**/${project}/us-central1/listConnections`, async (route) => {
      observedListCalls += 1;
      if (failNextList) {
        failNextList = false;
        injectedFailures += 1;
        await route.abort('failed');
      } else await route.continue();
    });

    await signIn(alice, accounts.alice);
    const send = alice.getByRole('button', { name: `Send connection request to ${accounts.blair.name}`, exact: true });
    const sendResult = alice.waitForResponse((response) => response.url().includes('/sendConnectionRequest'));
    await send.click();
    expect((await sendResult).status(), 'sendConnectionRequest callable status').toBe(200);
    const persistedRequest = await db.doc(pairPath()).get();
    expect(persistedRequest.get('status'), 'server persisted request').toBe('pending');
    await expect(alice.getByText('Connection request sent.', { exact: true })).toBeVisible();
    await requests(alice, 'sent', accounts.blair.uid);
    await expect(alice.getByRole('button', { name: `View ${accounts.blair.name}'s profile`, exact: true }).getByText(`@${accounts.blair.username}`, { exact: true })).toBeVisible();
    await alice.reload({ waitUntil: 'domcontentloaded' });
    await expect(alice.getByLabel('Profile tab', { exact: true })).toBeVisible();
    const requestAfterRefresh = await db.doc(pairPath()).get();
    expect(requestAfterRefresh.get('status'), 'request record after browser refresh').toBe('pending');
    await requests(alice, 'sent', accounts.blair.uid);
    await expect(alice.getByRole('button', { name: `View ${accounts.blair.name}'s profile`, exact: true }).getByText(`@${accounts.blair.username}`, { exact: true })).toBeVisible();
    await axe(alice, 'outgoing requests');

    await signIn(blair, accounts.blair);
    failNextList = true;
    await requests(blair, 'incoming');
    await expect(blair.getByRole('button', { name: 'Retry connections', exact: true })).toBeVisible();
    await clickCallable(blair, 'Retry connections', 'listConnections');
    await expect(blair.getByRole('button', { name: `View ${accounts.alice.name}'s profile`, exact: true }).getByText(`@${accounts.alice.username}`, { exact: true })).toBeVisible();
    expect(injectedFailures).toBe(1);
    expect(observedListCalls).toBeGreaterThanOrEqual(2);
    await axe(blair, 'incoming requests after retry');
    await clickCallable(blair, `Accept request from ${accounts.alice.name}`, 'respondConnectionRequest');
    await expect(blair.getByText('Inbox clear. Your pace, always.', { exact: true })).toBeVisible();
    await blair.getByRole('button', { name: 'View mutual friends', exact: true }).click();
    await expect(blair.getByRole('button', { name: `View ${accounts.alice.name}'s profile`, exact: true }).getByText(`@${accounts.alice.username}`, { exact: true })).toBeVisible();
    await axe(blair, 'accepted connections');
    await blair.getByRole('button', { name: `Remove ${accounts.alice.name} as a connection`, exact: true }).click();
    await clickCallable(blair, 'Remove connection', 'removeConnection');
    await expect(blair.getByText('Your circle starts with a hello.', { exact: true })).toBeVisible();

    // A different fresh request is declined by the recipient, then a third is
    // cancelled by the sender. Each screen is revisited to force a server read.
    await requests(alice, 'incoming');
    await alice.getByLabel('Discover tab', { exact: true }).click();
    await clickCallable(alice, `Send connection request to ${accounts.blair.name}`, 'sendConnectionRequest');
    await requests(blair, 'incoming');
    await expect(blair.getByRole('button', { name: `View ${accounts.alice.name}'s profile`, exact: true }).getByText(`@${accounts.alice.username}`, { exact: true })).toBeVisible();
    await clickCallable(blair, `Decline request from ${accounts.alice.name}`, 'respondConnectionRequest');
    await expect(blair.getByText('Inbox clear. Your pace, always.', { exact: true })).toBeVisible();

    await requests(alice, 'incoming');
    await alice.getByLabel('Discover tab', { exact: true }).click();
    await clickCallable(alice, `Send connection request to ${accounts.blair.name}`, 'sendConnectionRequest');
    await requests(alice, 'sent');
    await expect(alice.getByRole('button', { name: `View ${accounts.blair.name}'s profile`, exact: true }).getByText(`@${accounts.blair.username}`, { exact: true })).toBeVisible();
    await clickCallable(alice, `Cancel request to ${accounts.blair.name}`, 'cancelConnectionRequest');
    await expect(alice.getByText('No requests waiting.', { exact: true })).toBeVisible();

    await logout(blair);
    await signIn(blair, accounts.alice);
    await requests(blair, 'incoming');
    await expect(blair.getByText('Inbox clear. Your pace, always.', { exact: true })).toBeVisible();
    await blair.getByRole('button', { name: 'Sent requests', exact: true }).click();
    await expect(blair.getByText('No requests waiting.', { exact: true })).toBeVisible();
    expect(errors).toEqual([]);
    console.log('Connection browser journey passed: request, duplicate-safe server state, recipient accept/decline, sender cancel, participant removal, refresh, account switch, failure/Retry, and Axe on request/friend screens.');
  } catch (error) {
    const page = contexts[0] ? contexts[0].pages()[0] : null;
    if (page) {
      const visible = sanitize(await page.locator('body').innerText().catch(() => '')).slice(0, 1800);
      console.error(JSON.stringify({ url: page.url().split('?')[0], visible, browserErrors: errors }));
      await page.screenshot({ path: path.join(tmpdir(), `vibecheck-connections-${runId}.png`), fullPage: true }).catch(() => undefined);
    }
    throw error;
  } finally {
    await cleanup();
  }
})().catch((error) => { console.error(error.stack || error.message); process.exitCode = 1; });
