const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { createRequire } = require('node:module');
const { randomBytes } = require('node:crypto');
const { createServer } = require('node:net');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const backendRequire = createRequire(path.resolve(__dirname, '../../../backend/functions/package.json'));
const { initializeApp, deleteApp } = backendRequire('firebase-admin/app');
const { getAuth } = backendRequire('firebase-admin/auth');
const { getFirestore } = backendRequire('firebase-admin/firestore');
const intro = require('../src/features/onboarding/data/intro-vibe.json');
const { catalogueVersion } = require(path.resolve(__dirname, '../../../backend/functions/src/catalogue-validator.cjs'));

const project = 'demo-vibecheck-local';
for (const [key, value] of Object.entries({ GCLOUD_PROJECT: project, FIRESTORE_EMULATOR_HOST: '127.0.0.1:8080', FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099', EXPO_PUBLIC_FIREBASE_MODE: 'emulator' }))
  if (process.env[key] !== value) throw new Error(`${key} must be ${value} for the isolated blocking browser test.`);
if (!process.env.CHROMIUM_PATH || !fs.existsSync(process.env.CHROMIUM_PATH)) throw new Error('Set CHROMIUM_PATH to installed Google Chrome.');

const runId = `${Date.now().toString(36)}${randomBytes(5).toString('hex')}`;
const letters = runId.replace(/[0-9]/g, (digit) => String.fromCharCode(97 + Number(digit)));
const collegeId = `block-browser-${runId}`;
const collegeName = `BLOCK BROWSER ${letters.slice(0, 6).toUpperCase()}`;
const password = `Block-Browser-${runId}!`;
const accounts = {
  blocker: { uid: `block-browser-${runId}-owner`, email: `owner-${runId}@demo.vibecheck.test`, username: `owner${letters.slice(0, 8)}`, name: 'Block Browser Owner' },
  target: { uid: `block-browser-${runId}-peer`, email: `peer-${runId}@demo.vibecheck.test`, username: `peer${letters.slice(0, 9)}`, name: 'Block Browser Peer' },
};
const app = initializeApp({ projectId: project }, `blocking-browser-${runId}`);
const auth = getAuth(app);
const db = getFirestore(app);
const paths = new Set();
let browser;
let contexts = [];
let pages = [];
let server;
let port;

function sanitized(x) { return String(x || '').replace(/Bearer\s+[^\s"']+/gi, '[redacted-token]').replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]'); }
async function freePort() {
  const socket = createServer();
  await new Promise((resolve, reject) => { socket.once('error', reject); socket.listen(0, '127.0.0.1', resolve); });
  const p = socket.address().port;
  await new Promise((resolve) => socket.close(resolve));
  return p;
}
function staticServer() {
  const root = path.resolve(__dirname, '../dist');
  return http.createServer((req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400).end(); return; }
    let file = path.resolve(root, `.${pathname}`);
    if (!file.startsWith(root)) { res.writeHead(403).end(); return; }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
    if (!fs.existsSync(file)) { res.writeHead(503).end('Run emulator-mode npm run export:web first.'); return; }
    const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf' };
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
  });
}
async function call(name, account, data) {
  const tokenResponse = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: account.email, password, returnSecureToken: true }),
  });
  const token = (await tokenResponse.json()).idToken;
  if (!token) throw new Error('Synthetic account could not authenticate to Auth emulator.');
  const response = await fetch(`http://127.0.0.1:5001/${project}/us-central1/${name}`, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` }, body: JSON.stringify({ data }), signal: AbortSignal.timeout(30000),
  });
  const body = await response.json();
  if (!response.ok || body.error) throw new Error(`${name} failed (${body.error?.status || response.status}).`);
  return body.result;
}
async function seedAccount(account, avatar) {
  await auth.createUser({ uid: account.uid, email: account.email, password });
  const member = `colleges/${collegeId}/members/${account.uid}`;
  paths.add(member); paths.add(`colleges/${collegeId}/studentOnboarding/${account.uid}`); paths.add(`colleges/${collegeId}/publicProfiles/${account.uid}`);
  paths.add(`colleges/${collegeId}/privateDNA/${account.uid}`); paths.add(`colleges/${collegeId}/dnaHighlights/${account.uid}`); paths.add(`usernames/${account.username}`);
  await db.doc(member).create({ uid: account.uid, collegeId, status: 'approved', role: 'student' });
  await call('saveStudentProfile', account, { collegeId, username: account.username, displayName: account.name, bio: 'Synthetic blocking browser fixture.', avatar });
  let revision = 0;
  for (const question of intro.questions) {
    await call('saveIntroVibeAnswer', account, { collegeId, version: intro.version, questionId: question.id, optionId: question.options[0].id, expectedRevision: revision++ });
  }
  await call('completeIntroVibe', account, { collegeId, version: intro.version });
  const [m, o, p] = await Promise.all([db.doc(member).get(), db.doc(`colleges/${collegeId}/studentOnboarding/${account.uid}`).get(), db.doc(`colleges/${collegeId}/publicProfiles/${account.uid}`).get()]);
  if (m.get('collegeId') !== collegeId || m.get('status') !== 'approved' || m.get('role') !== 'student' || !o.get('profileComplete') || !o.get('introComplete') || o.get('answers')?.length !== 6 || p.get('username') !== account.username)
    throw new Error('Trusted browser fixture failed approved membership/completed onboarding validation.');
}
async function seed() {
  const directory = `collegeDirectory/${collegeId}`; paths.add(directory);
  await db.doc(directory).create({ collegeId, name: collegeName, label: collegeName, city: 'Local emulator', emailDomain: 'demo.vibecheck.test', active: true });
  await seedAccount(accounts.blocker, 1); await seedAccount(accounts.target, 2);
  paths.add(pairPath());
  await call('sendConnectionRequest', accounts.blocker, { collegeId, targetUid: accounts.target.uid });
  await call('respondConnectionRequest', accounts.target, { collegeId, senderUid: accounts.blocker.uid, decision: 'accept' });
  const dnaPath = `colleges/${collegeId}/privateDNA/${accounts.blocker.uid}`;
  await db.doc(dnaPath).set({
    ownerUid: accounts.blocker.uid, collegeId, version: catalogueVersion, revision: 0,
    responses: { 'style.q08': { version: catalogueVersion, questionId: 'style.q08', state: 'answered', optionIds: [], text: 'Synthetic answer before blocking', otherText: '', specialChoice: null, visibility: 'private', revision: 1 } },
    highlights: [], receipts: [],
  });
  await call('shareDNAAnswer', accounts.blocker, { collegeId, version: catalogueVersion, expectedRevision: 0, questionId: 'style.q08', audience: 'connections', operationId: `block-browser-share-${runId}` });
  const shared = await call('readSharedDNA', accounts.target, { collegeId, ownerUid: accounts.blocker.uid, audience: 'connections' });
  if (shared.answers.length !== 1 || shared.answers[0].answerLines[0] !== 'Synthetic answer before blocking')
    throw new Error('The accepted synthetic fixture did not establish a readable pre-block shared answer.');
}
function blockPath() { const p = `colleges/${collegeId}/studentBlocks/${accounts.blocker.uid}/targets/${accounts.target.uid}`; paths.add(p); return p; }
function pairPath() {
  const participants = [accounts.blocker.uid, accounts.target.uid].sort();
  const id = require('node:crypto').createHash('sha256').update(`${collegeId}\0${participants[0]}\0${participants[1]}`).digest('hex');
  const p = `colleges/${collegeId}/connections/${id}`; paths.add(p); return p;
}
async function cleanup() {
  blockPath(); pairPath(); paths.add(`colleges/${collegeId}/studentBlocks/${accounts.target.uid}`);
  paths.add(`colleges/${collegeId}/sharedDNA/${accounts.blocker.uid}`);
  await Promise.all([...paths].map((p) => p.includes('/studentBlocks/') || p.includes('/sharedDNA/') ? db.recursiveDelete(db.doc(p)).catch(() => undefined) : db.doc(p).delete().catch(() => undefined)));
  await Promise.all(Object.values(accounts).map((a) => auth.deleteUser(a.uid).catch(() => undefined)));
  for (const context of contexts) await context.close().catch(() => undefined);
  if (browser) await browser.close().catch(() => undefined);
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
  await deleteApp(app).catch(() => undefined);
}
async function signIn(page, account) {
  page.setDefaultTimeout(10000); page.setDefaultNavigationTimeout(15000);
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded', timeout: 15000 });
  await expect(page.getByRole('button', { name: 'Sign in with Google', exact: true })).toBeVisible();
  await page.getByLabel('Test account email', { exact: true }).fill(account.email);
  await page.getByLabel('Test account password', { exact: true }).fill(password);
  const directoryResponse = page.waitForResponse((r) => r.url().includes('/listCollegeDirectory'), { timeout: 20000 });
  await page.getByRole('button', { name: 'Sign in to local emulator', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'CHOOSE YOUR COLLEGE', exact: true })).toBeVisible({ timeout: 20000 });
  expect((await directoryResponse).status()).toBe(200);
  const college = page.getByRole('button', { name: new RegExp(`Apply to ${collegeName}`) });
  await expect(college).toBeVisible(); await college.click();
  const routeError = page.getByRole('alert');
  if (await routeError.count()) { const text = await routeError.first().innerText(); if (text.trim()) throw new Error(`Guarded routing failed: ${sanitized(text)}`); }
  await expect(page.getByLabel('Profile tab', { exact: true })).toBeVisible({ timeout: 20000 });
}
async function scan(page, label) {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(result.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length })), `Axe ${label}`).toEqual([]);
}
async function signOut(page) {
  await page.getByLabel('Profile tab', { exact: true }).click();
  await page.getByRole('button', { name: 'Open profile menu', exact: true }).click();
  await page.getByRole('button', { name: 'Settings and privacy', exact: true }).click();
  await page.getByRole('button', { name: 'Logout', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sign in to local emulator', exact: true })).toBeVisible();
}
async function browserCallableResult(page, name, account, data) {
  return page.evaluate(async ({ name, email, password, project, data }) => {
    const authResponse = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    const auth = await authResponse.json();
    if (!auth.idToken) return { authStatus: authResponse.status, functionStatus: 0, errorCode: 'AUTH_FAILED' };
    const response = await fetch(`http://127.0.0.1:5001/${project}/us-central1/${name}`, {
      method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${auth.idToken}` }, body: JSON.stringify({ data }),
    });
    const body = await response.json();
    return { authStatus: authResponse.status, functionStatus: response.status, errorCode: body.error?.status ?? null };
  }, { name, email: account.email, password, project, data });
}

(async () => {
  const errors = [];
  try {
    const exportRoot = path.resolve(__dirname, '../dist/_expo/static/js/web');
    const js = fs.readdirSync(exportRoot).find((f) => f.endsWith('.js'));
    const bundle = js ? fs.readFileSync(path.join(exportRoot, js), 'utf8') : '';
    if (!bundle.includes(project) || !bundle.includes('127.0.0.1') || bundle.includes('vibecheck-dev-1404') || bundle.includes('192.168.')) throw new Error('The fresh web bundle must target localhost/demo-vibecheck-local only.');
    await seed();
    port = await freePort(); server = staticServer();
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true, args: ['--no-sandbox', '--disable-gpu'] });
    const contextsNew = await Promise.all([browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })]);
    contexts = contextsNew; pages = await Promise.all(contexts.map((context) => context.newPage()));
    for (const page of pages) page.on('pageerror', (error) => errors.push(sanitized(error.message)));
    const [ownerPage, targetPage] = pages;
    await signIn(ownerPage, accounts.blocker);
    await signIn(targetPage, accounts.target);
    const discover = ownerPage.getByLabel('Discover tab', { exact: true }); await discover.click();
    await expect(ownerPage.getByRole('button', { name: `View ${accounts.target.name}'s profile`, exact: true })).toBeVisible();
    await ownerPage.getByRole('button', { name: `View ${accounts.target.name}'s profile`, exact: true }).click();
    await expect(ownerPage.getByRole('heading', { name: accounts.target.name, exact: true })).toBeVisible();
    await scan(ownerPage, 'Discover student detail before blocking');
    await targetPage.getByLabel('Discover tab', { exact: true }).click();
    await expect(targetPage.getByRole('button', { name: `View ${accounts.blocker.name}'s profile`, exact: true })).toBeVisible();
    await targetPage.getByRole('button', { name: `View ${accounts.blocker.name}'s profile`, exact: true }).click();
    await expect(targetPage.getByRole('heading', { name: accounts.blocker.name, exact: true })).toBeVisible();
    await targetPage.getByRole('button', { name: `View answers ${accounts.blocker.name} shared with accepted connections`, exact: true }).click();
    await expect(targetPage.getByText('Synthetic answer before blocking', { exact: true })).toBeVisible();
    await scan(targetPage, 'accepted reader shared answer before blocking');
    await targetPage.getByRole('button', { name: 'Go back', exact: true }).click();
    await expect(targetPage.getByRole('heading', { name: accounts.blocker.name, exact: true })).toBeVisible();
    await ownerPage.getByRole('button', { name: `Block ${accounts.target.name}`, exact: true }).click();
    await expect(ownerPage.getByRole('heading', { name: 'Block this student?', exact: true })).toBeVisible();
    await ownerPage.getByRole('button', { name: 'Keep student unblocked', exact: true }).click();
    await expect(ownerPage.getByRole('heading', { name: accounts.target.name, exact: true })).toBeVisible();

    let failOnce = true;
    await ownerPage.route(`**/${project}/us-central1/blockStudent`, async (route) => {
      if (failOnce) { failOnce = false; await route.abort('failed'); }
      else await route.continue();
    });
    await ownerPage.getByRole('button', { name: `Block ${accounts.target.name}`, exact: true }).click();
    await ownerPage.getByRole('button', { name: 'Confirm block', exact: true }).click();
    await expect(ownerPage.getByRole('dialog', { name: 'Block this student?' }).getByText(/Could not reach the local student safety service/i)).toBeVisible();
    expect((await db.doc(blockPath()).get()).exists).toBe(false, 'an injected request failure must not create a block');
    await expect(ownerPage.getByRole('button', { name: 'Retry block', exact: true })).toBeVisible();
    const successfulBlock = ownerPage.waitForResponse((r) => r.url().includes('/blockStudent') && r.status() === 200, { timeout: 20000 });
    await ownerPage.getByRole('button', { name: 'Retry block', exact: true }).click();
    await successfulBlock; await ownerPage.unroute(`**/${project}/us-central1/blockStudent`);
    expect((await db.doc(blockPath()).get()).exists).toBe(true);
    expect((await db.doc(pairPath()).get()).exists).toBe(false);
    await expect(ownerPage.getByLabel('Discover tab', { exact: true })).toBeVisible();
    await ownerPage.getByLabel('Discover tab', { exact: true }).click();
    await expect(ownerPage.getByRole('button', { name: `View ${accounts.target.name}'s profile`, exact: true })).toHaveCount(0);
    await scan(ownerPage, 'Discover list with blocked profile filtered');

    await targetPage.reload({ waitUntil: 'domcontentloaded' });
    await expect(targetPage.getByLabel('Home tab', { exact: true })).toBeVisible();
    await targetPage.getByLabel('Discover tab', { exact: true }).click();
    await expect(targetPage.getByRole('button', { name: `View ${accounts.blocker.name}'s profile`, exact: true })).toHaveCount(0);
    const directDetail = await call('getDiscoverStudent', accounts.target, { collegeId, studentUid: accounts.blocker.uid }).then(() => 'available', (error) => error.message);
    expect(directDetail).toContain('getDiscoverStudent failed (NOT_FOUND)');
    expect(await browserCallableResult(targetPage, 'sendConnectionRequest', accounts.target, { collegeId, targetUid: accounts.blocker.uid })).toEqual({ authStatus: 200, functionStatus: 404, errorCode: 'NOT_FOUND' });
    for (const audience of ['college', 'connections']) {
      expect(await browserCallableResult(targetPage, 'readSharedDNA', accounts.target, { collegeId, ownerUid: accounts.blocker.uid, audience })).toEqual({ authStatus: 200, functionStatus: 404, errorCode: 'NOT_FOUND' });
    }

    await ownerPage.getByLabel('Profile tab', { exact: true }).click();
    await ownerPage.getByRole('button', { name: 'Open profile menu', exact: true }).click();
    await ownerPage.getByRole('button', { name: 'Settings and privacy', exact: true }).click();
    await ownerPage.getByRole('button', { name: /Safety & hidden words/ }).click();
    await expect(ownerPage.getByText(accounts.target.name, { exact: true })).toBeVisible();
    await scan(ownerPage, 'owner-only blocked students list');
    await ownerPage.getByRole('button', { name: `Unblock ${accounts.target.name}`, exact: true }).click();
    await expect(ownerPage.getByRole('heading', { name: 'Unblock this student?', exact: true })).toBeVisible();
    const unblockResponse = ownerPage.waitForResponse((r) => r.url().includes('/unblockStudent') && r.status() === 200, { timeout: 20000 });
    await ownerPage.getByRole('button', { name: 'Confirm unblock', exact: true }).click(); await unblockResponse;
    expect((await db.doc(blockPath()).get()).exists).toBe(false);
    expect((await db.doc(pairPath()).get()).exists).toBe(false, 'unblock never restores a connection');
    await targetPage.reload({ waitUntil: 'domcontentloaded' });
    await expect(targetPage.getByLabel('Home tab', { exact: true })).toBeVisible();
    await targetPage.getByLabel('Discover tab', { exact: true }).click();
    await expect(targetPage.getByRole('button', { name: `View ${accounts.blocker.name}'s profile`, exact: true })).toBeVisible();
    await targetPage.getByRole('button', { name: `View ${accounts.blocker.name}'s profile`, exact: true }).click();
    await expect(targetPage.getByRole('heading', { name: accounts.blocker.name, exact: true })).toBeVisible();
    await expect(targetPage.getByRole('button', { name: `View answers ${accounts.blocker.name} shared with accepted connections`, exact: true })).toHaveCount(0, 'unblock does not restore the connection or its answer action');
    await signOut(ownerPage);
    await signIn(ownerPage, accounts.target);
    await ownerPage.getByLabel('Profile tab', { exact: true }).click();
    await ownerPage.getByRole('button', { name: 'Open profile menu', exact: true }).click();
    await ownerPage.getByRole('button', { name: 'Settings and privacy', exact: true }).click();
    await ownerPage.getByRole('button', { name: /Safety & hidden words/ }).click();
    await expect(ownerPage.getByText('You have not blocked any students.', { exact: true })).toBeVisible();
    expect(errors, 'sanitized page errors').toEqual([]);
    console.log('Connected block browser journey passed: confirmation cancel, injected failure/Retry, two-way Discover filtering/detail denial, owner-only list, explicit unblock, no relationship restoration, account switch and Axe list/detail scans.');
  } catch (error) {
    console.error(sanitized(error?.stack || error));
    for (const [i, page] of pages.entries()) try {
      console.error(`Browser state ${i + 1}: ${sanitized(page.url())}`);
      console.error(`Browser state ${i + 1}: ${sanitized((await page.locator('body').innerText()).slice(0, 1800))}`);
    } catch {}
    process.exitCode = 1;
  } finally { await cleanup(); }
})();
