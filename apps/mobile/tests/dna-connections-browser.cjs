const { chromium, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { createHash, randomBytes } = require('node:crypto');
const { createRequire } = require('node:module');
const { createServer } = require('node:net');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const backendRequire = createRequire(path.resolve(__dirname, '../../../backend/functions/package.json'));
const { initializeApp, deleteApp } = backendRequire('firebase-admin/app');
const { getAuth } = backendRequire('firebase-admin/auth');
const { getFirestore } = backendRequire('firebase-admin/firestore');
const intro = require('../src/features/onboarding/data/intro-vibe.json');

const project = 'demo-vibecheck-local';
if (process.env.GCLOUD_PROJECT !== project || process.env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080' || process.env.FIREBASE_AUTH_EMULATOR_HOST !== '127.0.0.1:9099') {
  throw new Error('Set GCLOUD_PROJECT and both emulator hosts to demo-vibecheck-local before running this browser test.');
}
if (process.env.EXPO_PUBLIC_FIREBASE_MODE !== 'emulator' || !process.env.CHROMIUM_PATH || !fs.existsSync(process.env.CHROMIUM_PATH)) {
  throw new Error('Use an emulator-mode export and set CHROMIUM_PATH to installed Google Chrome.');
}
const runId = `${Date.now().toString(36)}${randomBytes(5).toString('hex')}`;
const letters = runId.replace(/[0-9]/g, (digit) => String.fromCharCode(97 + Number(digit)));
const collegeId = `dna-share-${runId}`;
const collegeLabel = `DNA SHARE ${letters.slice(0, 6).toUpperCase()}`;
const password = `DNA-Share-${runId}!`;
const accounts = {
  owner: { uid: `dna-share-${runId}-owner`, email: `owner-${runId}@demo.vibecheck.test`, username: `owner${letters.slice(0, 8)}`, name: 'DNA Share Owner' },
  reader: { uid: `dna-share-${runId}-reader`, email: `reader-${runId}@demo.vibecheck.test`, username: `reader${letters.slice(0, 8)}`, name: 'DNA Share Reader' },
  stranger: { uid: `dna-share-${runId}-stranger`, email: `stranger-${runId}@demo.vibecheck.test`, username: `stranger${letters.slice(0, 7)}`, name: 'DNA Share Stranger' },
};
const app = initializeApp({ projectId: project }, `dna-connections-browser-${runId}`);
const auth = getAuth(app);
const db = getFirestore(app);
const paths = new Set();
let browser;
let contexts = [];
let activePages = [];
let server;
let port;
let injectedFailure = false;
let failedReadCalls = 0;
let successfulReadCalls = 0;

function sanitize(value) {
  return String(value || '').replace(/Bearer\s+[^\s"']+/gi, '[redacted-token]').replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]');
}

async function ephemeralPort() {
  const socket = createServer();
  await new Promise((resolve, reject) => { socket.once('error', reject); socket.listen(0, '127.0.0.1', resolve); });
  const value = socket.address().port;
  await new Promise((resolve, reject) => socket.close((error) => error ? reject(error) : resolve()));
  return value;
}

function staticServer() {
  const root = path.resolve(__dirname, '../dist');
  return http.createServer((request, response) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
    catch { response.writeHead(400).end(); return; }
    let file = path.resolve(root, `.${pathname}`);
    if (!file.startsWith(root)) { response.writeHead(403).end(); return; }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) file = path.join(root, 'index.html');
    if (!fs.existsSync(file)) { response.writeHead(503).end('Run an emulator-mode web export first.'); return; }
    const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.ttf': 'font/ttf' };
    response.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(response);
  });
}

async function authToken(account) {
  const response = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: account.email, password, returnSecureToken: true }),
  });
  const body = await response.json();
  if (!response.ok || !body.idToken) throw new Error(`Synthetic Auth fixture could not sign in (${response.status}).`);
  return body.idToken;
}

async function callable(name, account, data) {
  const token = await authToken(account);
  const response = await fetch(`http://127.0.0.1:5001/${project}/us-central1/${name}`, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
    body: JSON.stringify({ data }), signal: AbortSignal.timeout(60000),
  });
  const body = await response.json();
  if (!response.ok || body.error) throw new Error(`${name} failed (${body.error?.status || response.status}).`);
  return body.result;
}

async function seedAccount(account, avatar) {
  await auth.createUser({ uid: account.uid, email: account.email, password });
  const memberPath = `colleges/${collegeId}/members/${account.uid}`;
  paths.add(memberPath);
  paths.add(`colleges/${collegeId}/studentOnboarding/${account.uid}`);
  paths.add(`colleges/${collegeId}/publicProfiles/${account.uid}`);
  paths.add(`colleges/${collegeId}/privateDNA/${account.uid}`);
  paths.add(`colleges/${collegeId}/dnaHighlights/${account.uid}`);
  paths.add(`usernames/${account.username}`);
  await db.doc(memberPath).create({ uid: account.uid, collegeId, role: 'student', status: 'approved' });
  await callable('saveStudentProfile', account, { collegeId, username: account.username, displayName: account.name, bio: 'Synthetic answer-sharing browser fixture.', avatar });
  let revision = 0;
  for (const question of intro.questions) {
    await callable('saveIntroVibeAnswer', account, { collegeId, version: intro.version, questionId: question.id, optionId: question.options[0].id, expectedRevision: revision });
    revision += 1;
  }
  await callable('completeIntroVibe', account, { collegeId, version: intro.version });
  const [member, onboarding, profile] = await Promise.all([
    db.doc(memberPath).get(),
    db.doc(`colleges/${collegeId}/studentOnboarding/${account.uid}`).get(),
    db.doc(`colleges/${collegeId}/publicProfiles/${account.uid}`).get(),
  ]);
  if (!member.exists || member.get('collegeId') !== collegeId || member.get('status') !== 'approved' || member.get('role') !== 'student' ||
      !onboarding.exists || onboarding.get('profileComplete') !== true || onboarding.get('introComplete') !== true || onboarding.get('version') !== intro.version ||
      onboarding.get('answers').length !== 6 || onboarding.get('revision') !== 6 || onboarding.get('profile.username') !== account.username ||
      !profile.exists || profile.get('username') !== account.username)
    throw new Error('The trusted synthetic fixture did not reach the expected approved and completed state.');
}

async function seedFixture() {
  const directoryPath = `collegeDirectory/${collegeId}`;
  paths.add(directoryPath);
  await db.doc(directoryPath).create({ collegeId, name: collegeLabel, label: collegeLabel, city: 'Local emulator', emailDomain: 'demo.vibecheck.test', active: true });
  await seedAccount(accounts.owner, 1);
  await seedAccount(accounts.reader, 2);
  await seedAccount(accounts.stranger, 3);
}

function relationshipPath(a, b) {
  const participants = [a, b].sort();
  const id = createHash('sha256').update(`${collegeId}\0${participants[0]}\0${participants[1]}`).digest('hex');
  const value = `colleges/${collegeId}/connections/${id}`;
  paths.add(value);
  return value;
}

async function cleanup() {
  relationshipPath(accounts.owner.uid, accounts.reader.uid);
  await Promise.all([...paths].map((item) => {
    if (item.startsWith(`colleges/${collegeId}/sharedDNA/`)) return db.recursiveDelete(db.doc(item)).catch(() => undefined);
    return db.doc(item).delete().catch(() => undefined);
  }));
  await Promise.all(Object.values(accounts).map((account) => auth.deleteUser(account.uid).catch(() => undefined)));
  for (const context of contexts) await context.close().catch(() => undefined);
  if (browser) await browser.close().catch(() => undefined);
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
  await deleteApp(app).catch(() => undefined);
}

async function signIn(page, account) {
  page.setDefaultTimeout(10000);
  page.setDefaultNavigationTimeout(15000);
  console.log(`Opening local browser session for ${account.name}.`);
  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded', timeout: 15000 });
  console.log(`Sign-in screen state: ${sanitize(await page.evaluate(() => document.body.innerText.slice(0, 1400)))}`);
  await expect(page.getByRole('button', { name: 'Sign in with Google', exact: true })).toBeVisible();
  await page.getByLabel('Test account email', { exact: true }).fill(account.email);
  await page.getByLabel('Test account password', { exact: true }).fill(password);
  const directoryResponse = waitForCallable(page, 'listCollegeDirectory');
  console.log(`Signing in local synthetic account ${account.name}.`);
  await page.getByRole('button', { name: 'Sign in to local emulator', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'CHOOSE YOUR COLLEGE', exact: true })).toBeVisible();
  expect((await directoryResponse).status()).toBe(200);
  await expect(page.getByRole('button', { name: new RegExp(`Apply to ${collegeLabel}`) })).toBeVisible();
  await page.getByRole('button', { name: new RegExp(`Apply to ${collegeLabel}`) }).click();
  const alert = page.getByRole('alert');
  if (await alert.count()) {
    const message = (await alert.first().innerText()).trim();
    if (message) throw new Error(`College routing error: ${sanitize(message)}`);
  }
  await expect(page.getByLabel('Profile tab', { exact: true })).toBeVisible();
}

async function discoverStudent(page, account) {
  const listResponse = waitForCallable(page, 'listDiscoverStudents');
  await page.getByLabel('Discover tab', { exact: true }).click();
  expect((await listResponse).status()).toBe(200);
  await expect(page.getByRole('button', { name: `View ${account.name}'s profile`, exact: true })).toBeVisible({ timeout: 10000 });
  console.log(`Discover list loaded ${account.name}.`);
  const detailResponse = waitForCallable(page, 'getDiscoverStudent');
  await page.getByRole('button', { name: `View ${account.name}'s profile`, exact: true }).click();
  expect((await detailResponse).status()).toBe(200);
  await expect(page.getByRole('heading', { name: account.name, exact: true })).toBeVisible({ timeout: 10000 });
  console.log(`Discover detail loaded ${account.name}.`);
}

async function openRequests(page) {
  await page.getByLabel('Discover tab', { exact: true }).click();
  const requests = page.getByRole('button', { name: 'View connection requests', exact: true });
  if (!(await requests.isVisible().catch(() => false))) {
    await expect(page.getByRole('button', { name: 'Explore more people', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Explore more people', exact: true }).click();
  }
  await expect(requests).toBeVisible();
  await requests.click();
}

async function openMutuals(page, account) {
  const listResponse = waitForCallable(page, 'listConnections');
  await page.getByRole('button', { name: 'View mutual friends', exact: true }).click();
  expect((await listResponse).status()).toBe(200);
  await expect(page.getByRole('button', { name: `View ${account.name}'s profile`, exact: true })).toBeVisible({ timeout: 10000 });
}

async function openQuestion(page) {
  await page.getByLabel('Profile tab', { exact: true }).click();
  await page.getByRole('button', { name: 'Open my Vibe DNA', exact: true }).click();
  await page.getByRole('button', { name: 'Open my DNA Lab', exact: true }).click();
  await page.getByRole('button', { name: 'Explore Style & Self-Expression', exact: true }).click();
  await page.getByRole('button', { name: 'Open prompt 8', exact: true }).click();
}

async function returnToProfileTab(page) {
  const profileTab = page.getByLabel('Profile tab', { exact: true });
  for (let attempt = 0; attempt < 4 && !(await profileTab.isVisible().catch(() => false)); attempt += 1) {
    await expect(page.getByRole('button', { name: 'Go back', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Go back', exact: true }).click();
  }
  await expect(profileTab).toBeVisible();
}

async function axe(page, label) {
  const report = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(report.violations.map((item) => ({ id: item.id, impact: item.impact, nodes: item.nodes.length })), `Axe ${label}`).toEqual([]);
}

function waitForCallable(page, name) {
  return page.waitForResponse(
    (response) => response.url().includes(`/${name}`),
    { timeout: 30000 },
  );
}

async function strangerReadDenied(page) {
  const result = await page.evaluate(async ({ email, password, project, collegeId, ownerUid }) => {
    const authResult = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
    const authBody = await authResult.json();
    if (!authBody.idToken) return { authStatus: authResult.status, functionStatus: 0, errorCode: 'SYNTHETIC_AUTH_FAILED' };
    const response = await fetch(`http://127.0.0.1:5001/${project}/us-central1/readSharedDNA`, {
      method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${authBody.idToken}` },
      body: JSON.stringify({ data: { collegeId, ownerUid, audience: 'connections' } }),
    });
    const body = await response.json();
    return { authStatus: authResult.status, functionStatus: response.status, errorCode: body.error?.status || null };
  }, { email: accounts.stranger.email, password, project, collegeId, ownerUid: accounts.owner.uid });
  expect(result, 'stranger sees only sanitized status').toEqual({ authStatus: 200, functionStatus: 403, errorCode: 'PERMISSION_DENIED' });
}

(async () => {
  const browserErrors = [];
  try {
    const bundleDir = path.resolve(__dirname, '../dist/_expo/static/js/web');
    const jsFile = fs.readdirSync(bundleDir).find((name) => name.endsWith('.js'));
    const bundle = jsFile ? fs.readFileSync(path.join(bundleDir, jsFile), 'utf8') : '';
    if (!bundle.includes(project) || !bundle.includes('127.0.0.1') || bundle.includes('vibecheck-dev-1404') || bundle.includes('192.168.'))
      throw new Error('Fresh web bundle must target demo-vibecheck-local on localhost only.');
    await seedFixture();
    console.log('Synthetic approved student fixtures are ready.');
    port = await ephemeralPort();
    server = staticServer();
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true, args: ['--no-sandbox', '--disable-gpu'] });
    console.log('Chrome launched for connected DNA sharing checks.');
    const ownerContext = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    const readerContext = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
    contexts = [ownerContext, readerContext];
    const ownerPage = await ownerContext.newPage();
    const readerPage = await readerContext.newPage();
    activePages = [ownerPage, readerPage];
    for (const page of activePages) page.on('pageerror', (error) => browserErrors.push(sanitize(error.message)));

    await signIn(ownerPage, accounts.owner);
    console.log('Owner reached the guarded student shell.');
    await discoverStudent(ownerPage, accounts.reader);
    console.log('Sending owner-to-reader request.');
    const sendResponse = waitForCallable(ownerPage, 'sendConnectionRequest');
    await ownerPage.getByRole('button', { name: `Send connection request to ${accounts.reader.name}`, exact: true }).click();
    expect((await sendResponse).status()).toBe(200);
    expect((await db.doc(relationshipPath(accounts.owner.uid, accounts.reader.uid)).get()).get('status')).toBe('pending');

    await signIn(readerPage, accounts.reader);
    console.log('Reader reached the guarded student shell.');
    await openRequests(readerPage);
    const acceptResponse = waitForCallable(readerPage, 'respondConnectionRequest');
    await readerPage.getByRole('button', { name: `Accept request from ${accounts.owner.name}`, exact: true }).click();
    expect((await acceptResponse).status()).toBe(200);
    const pairAfterAccept = await db.doc(relationshipPath(accounts.owner.uid, accounts.reader.uid)).get();
    expect(pairAfterAccept.get('status')).toBe('accepted');
    expect(pairAfterAccept.get('acceptedAt')).toBeTruthy();

    await ownerPage.getByRole('button', { name: 'Go back', exact: true }).click();
    await openRequests(ownerPage);
    await openMutuals(ownerPage, accounts.reader);
    await ownerPage.getByLabel('Profile tab', { exact: true }).click();

    await openQuestion(ownerPage);
    const answerInput = ownerPage.getByLabel('Your written response', { exact: true });
    const sharedText = `Explicit answer ${runId}`;
    await answerInput.fill(sharedText);
    const saveResponse = waitForCallable(ownerPage, 'saveDNAAnswer');
    await ownerPage.getByRole('button', { name: 'Next prompt', exact: true }).click();
    expect((await saveResponse).status()).toBe(200);
    await expect(ownerPage.getByText('Prompt 9 of 10 · optional', { exact: true })).toBeVisible();
    await ownerPage.getByRole('button', { name: 'Previous prompt', exact: true }).click();
    await expect(answerInput).toHaveValue(sharedText);
    const shareButton = ownerPage.getByRole('button', { name: 'Share saved answer with accepted connections', exact: true });
    await expect(shareButton).toBeVisible();
    const shareResponse = waitForCallable(ownerPage, 'shareDNAAnswer');
    await shareButton.click();
    await ownerPage.getByRole('button', { name: 'Confirm sharing choice', exact: true }).click();
    expect((await shareResponse).status()).toBe(200);
    await expect(ownerPage.getByRole('button', { name: 'Update sharing to accepted connections', exact: true })).toBeVisible();
    const projectionPath = `colleges/${collegeId}/sharedDNA/${accounts.owner.uid}/answers/style.q08`;
    paths.add(`colleges/${collegeId}/sharedDNA/${accounts.owner.uid}`);
    expect((await db.doc(projectionPath).get()).get('audience')).toBe('connections');

    let failOneSharedRead = true;
    await readerPage.route(`**/${project}/us-central1/readSharedDNA`, async (route) => {
      if (failOneSharedRead) { failOneSharedRead = false; injectedFailure = true; failedReadCalls += 1; await route.abort('failed'); }
      else { successfulReadCalls += 1; await route.continue(); }
    });
    await discoverStudent(readerPage, accounts.owner);
    await axe(readerPage, 'connected student detail');
    await readerPage.getByRole('button', { name: `View answers ${accounts.owner.name} shared with accepted connections`, exact: true }).click();
    await expect(readerPage.getByRole('button', { name: 'Retry shared answers', exact: true })).toBeVisible();
    const retryResponse = waitForCallable(readerPage, 'readSharedDNA');
    await readerPage.getByRole('button', { name: 'Retry shared answers', exact: true }).click();
    expect((await retryResponse).status()).toBe(200);
    await expect(readerPage.getByText(sharedText, { exact: true })).toBeVisible();
    expect(injectedFailure).toBe(true);
    expect(failedReadCalls).toBe(1);
    expect(successfulReadCalls).toBeGreaterThanOrEqual(1);
    await axe(readerPage, 'explicitly shared answer detail');

    // A same-college approved student without an accepted pair is rejected by the actual callable.
    await strangerReadDenied(readerPage);
    await readerPage.reload({ waitUntil: 'domcontentloaded' });
    await expect(readerPage.getByLabel('Profile tab', { exact: true })).toBeVisible();
    await discoverStudent(readerPage, accounts.owner);
    await expect(readerPage.getByRole('button', { name: `View answers ${accounts.owner.name} shared with accepted connections`, exact: true })).toBeVisible();
    await readerPage.getByRole('button', { name: `View answers ${accounts.owner.name} shared with accepted connections`, exact: true }).click();
    await expect(readerPage.getByText(sharedText, { exact: true })).toBeVisible();

    // The owner revokes the answer. The open reader page rechecks access and clears it.
    const unshareResponse = waitForCallable(ownerPage, 'shareDNAAnswer');
    await ownerPage.getByRole('button', { name: 'Make saved answer private', exact: true }).click();
    await ownerPage.getByRole('button', { name: 'Confirm sharing choice', exact: true }).click();
    expect((await unshareResponse).status()).toBe(200);
    await expect(readerPage.getByText('No answers shared with connections.', { exact: true })).toBeVisible({ timeout: 35000 });
    await expect(readerPage.getByText(sharedText, { exact: true })).toHaveCount(0);

    // Removing the relationship denies the next server read. The old grant is not reused on reconnect.
    await returnToProfileTab(ownerPage);
    await openRequests(ownerPage);
    await openMutuals(ownerPage, accounts.reader);
    await ownerPage.getByRole('button', { name: `Remove ${accounts.reader.name} as a connection`, exact: true }).click();
    const removeResponse = waitForCallable(ownerPage, 'removeConnection');
    await ownerPage.getByRole('button', { name: 'Remove connection', exact: true }).click();
    expect((await removeResponse).status()).toBe(200);
    const removed = await db.doc(relationshipPath(accounts.owner.uid, accounts.reader.uid)).get();
    expect(removed.get('status')).toBe('removed');
    await strangerReadDenied(readerPage);
    await ownerPage.getByLabel('Discover tab', { exact: true }).click();
    await axe(ownerPage, 'Discover list after relationship removal');

    // Logout/account switch clears the old shared route and does not expose owner answers to the stranger.
    await readerPage.getByLabel('Profile tab', { exact: true }).click();
    await readerPage.getByRole('button', { name: 'Open profile menu', exact: true }).click();
    await readerPage.getByRole('button', { name: 'Settings and privacy', exact: true }).click();
    await readerPage.getByRole('button', { name: 'Logout', exact: true }).click();
    await readerPage.getByRole('button', { name: 'Sign out', exact: true }).click();
    await expect(readerPage.getByRole('button', { name: 'Sign in to local emulator', exact: true })).toBeVisible();
    await signIn(readerPage, accounts.stranger);
    await discoverStudent(readerPage, accounts.owner);
    await expect(readerPage.getByRole('button', { name: `View answers ${accounts.owner.name} shared with accepted connections`, exact: true })).toHaveCount(0);
    expect(browserErrors, 'sanitized browser errors').toEqual([]);
    console.log('DNA connections browser journey passed: explicit share, accepted reader, unauthorized denial, share Retry/unshare, removal, refresh, account switch and Axe.');
  } catch (error) {
    console.error(sanitize(error?.stack || error));
    for (const [index, page] of activePages.entries()) {
      try {
        console.error(`Browser state ${index + 1}: URL ${sanitize(page.url())}`);
        console.error(`Browser state ${index + 1}: ${sanitize((await page.locator('body').innerText()).slice(0, 2400))}`);
      } catch { /* Browser may already have closed. */ }
    }
    process.exitCode = 1;
  } finally {
    await cleanup();
  }
})();
