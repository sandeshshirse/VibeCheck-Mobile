const { chromium, expect: baseExpect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { spawn } = require('node:child_process');
const { createRequire } = require('node:module');
const requireBackend = createRequire(require('node:path').resolve(__dirname, '../../../backend/functions/package.json'));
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
const server = spawn('node', ['scripts/serve-web.cjs'], { cwd: __dirname + '/..', env: { ...process.env, PORT: '8099' }, stdio: 'ignore' });

const adminApp = initializeApp({ projectId: project }, 'discover-connected-browser');
const adminAuth = getAuth(adminApp);
const db = getFirestore(adminApp);
const fixture = { collegeId: `discover-browser-${Date.now()}`, email: `discover-browser-${Date.now()}@example.test`, password: 'DiscoverBrowser-2026!' };
let fixtureUid;
const completedSetup = () => ({
  version: introCatalogue.version,
  profile: { username: 'browserfixture', displayName: 'Browser Fixture Student', bio: 'Synthetic browser fixture', avatar: 0 },
  profileComplete: true,
  answers: introCatalogue.questions.map((question) => ({ questionId: question.id, optionId: question.options[0].id })),
  revision: 6,
  introComplete: true,
  summary: { version: introCatalogue.version, answeredCount: 6, tags: [], completedCategoryIds: [], text: 'Synthetic browser fixture.' },
});

async function seedFixture() {
  const user = await adminAuth.createUser({ email: fixture.email, password: fixture.password });
  fixtureUid = user.uid;
  await db.doc(`collegeDirectory/${fixture.collegeId}`).set({ collegeId: fixture.collegeId, name: 'Browser Test College', label: 'BROWSER TEST', city: 'Local', emailDomain: 'browser.test', active: true });
  await db.doc(`colleges/${fixture.collegeId}/members/${fixtureUid}`).set({ collegeId: fixture.collegeId, uid: fixtureUid, status: 'approved', role: 'student' });
  await db.doc(`colleges/${fixture.collegeId}/studentOnboarding/${fixtureUid}`).set(completedSetup());
  for (let i = 0; i < 22; i += 1) {
    const target = await adminAuth.createUser({ email: `discover-browser-target-${Date.now()}-${i}@example.test`, password: fixture.password });
    await db.doc(`colleges/${fixture.collegeId}/members/${target.uid}`).set({ collegeId: fixture.collegeId, uid: target.uid, status: 'approved', role: 'student' });
    await db.doc(`colleges/${fixture.collegeId}/studentOnboarding/${target.uid}`).set(completedSetup());
    await db.doc(`colleges/${fixture.collegeId}/publicProfiles/${target.uid}`).set({ username: `browseruser${i}`, displayName: `Browser Student ${i}`, bio: 'Synthetic browser fixture', avatar: 'preset-0' });
  }
  const [directory, membership, onboarding] = await Promise.all([
    db.doc(`collegeDirectory/${fixture.collegeId}`).get(),
    db.doc(`colleges/${fixture.collegeId}/members/${fixtureUid}`).get(),
    db.doc(`colleges/${fixture.collegeId}/studentOnboarding/${fixtureUid}`).get(),
  ]);
  if (!directory.exists || directory.get('collegeId') !== fixture.collegeId || !membership.exists || membership.get('collegeId') !== fixture.collegeId || membership.get('status') !== 'approved' || !onboarding.exists || onboarding.get('profile.username') !== 'browserfixture') {
    throw new Error('Synthetic Discover fixture college, membership or onboarding records are inconsistent.');
  }
}

async function cleanupFixture() {
  if (!fixtureUid) return;
  const snap = await db.collection(`colleges/${fixture.collegeId}/members`).get();
  await Promise.all(snap.docs.map(async (doc) => { await doc.ref.delete(); await adminAuth.deleteUser(doc.id).catch(() => undefined); }));
  for (const collection of ['studentOnboarding', 'publicProfiles']) {
    const records = await db.collection(`colleges/${fixture.collegeId}/${collection}`).get();
    await Promise.all(records.docs.map((doc) => doc.ref.delete()));
  }
  await db.doc(`collegeDirectory/${fixture.collegeId}`).delete();
  await deleteApp(adminApp);
}

async function signIn(page) {
  await expect(page.getByRole('button', { name: 'Sign in with Google', exact: true })).toBeVisible();
  await page.getByLabel('Test account email', { exact: true }).fill(fixture.email);
  await page.getByLabel('Test account password', { exact: true }).fill(fixture.password);
  await page.getByRole('button', { name: 'Sign in to local emulator', exact: true }).click();
  const collegeHeading = page.getByRole('heading', { name: 'CHOOSE YOUR COLLEGE', exact: true });
  await expect(collegeHeading).toBeVisible();
  const collegeButton = page.getByRole('button', { name: /Apply to BROWSER TEST/i });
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

async function logout(page) {
  await page.getByLabel('Profile tab', { exact: true }).click();
  await page.getByRole('button', { name: 'Open profile menu', exact: true }).click();
  await page.getByRole('button', { name: 'Settings and privacy', exact: true }).click();
  await page.getByRole('button', { name: 'Logout', exact: true }).click();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Sign in to local emulator', exact: true })).toBeVisible();
}

(async () => {
  let browser;
  let context;
  let page;
  const browserErrors = [];
  try {
    await seedFixture();
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true, args: ['--no-sandbox', '--disable-gpu'] });
    const existingContextOptions = { viewport: { width: 390, height: 844 } };
    context = await browser.newContext(existingContextOptions);
    page = await context.newPage();
    page.on('pageerror', (error) => browserErrors.push(String(error.message || error)));
    await page.goto('http://127.0.0.1:8099', { waitUntil: 'networkidle' });
    await signIn(page);

    let failed = false;
    const callableStatuses = [];
    const callablePattern = `**/${project}/us-central1/listDiscoverStudents`;
    page.on('response', async (response) => {
      if (!response.url().includes(`/us-central1/listDiscoverStudents`)) return;
      const entry = { status: response.status(), injectedFailure: false, error: '' };
      if (response.status() >= 400) {
        try { entry.error = String((await response.json()).error?.status || '').slice(0, 80); } catch {}
      }
      callableStatuses.push(entry);
    });
    await page.route(callablePattern, (route) => {
      if (!failed) { failed = true; return route.abort('failed'); }
      return route.continue();
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('button', { name: 'Retry', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Retry', exact: true }).click();
    await expect(page.getByText(/LOADED STUDENT/)).toBeVisible();
    expect(failed).toBe(true);
    expect(callableStatuses.some((entry) => entry.status === 200)).toBe(true);
    await page.unroute(callablePattern);

    const cards = page.locator('[data-testid="connected-student-card"]');
    const first = page.getByRole('button', { name: /View .*'s profile/ }).first();
    await expect(first).toBeVisible();
    const firstLabel = await first.getAttribute('aria-label');
    await first.click();
    await expect(page.getByText(/Connected profile data is limited/)).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('textbox', { name: 'Search loaded students' })).toBeVisible();
    await page.getByRole('textbox', { name: 'Search loaded students' }).fill('unlikely-no-match');
    await expect(page.getByText('No loaded students match that search.')).toBeVisible();
    if (await page.getByRole('button', { name: 'Load more', exact: true }).count()) {
      await expect(page.getByRole('button', { name: 'Load more', exact: true })).toBeVisible();
    }
    await page.getByRole('textbox', { name: 'Search loaded students' }).fill('');
    const before = await page.getByTestId('connected-student-card').count();
    if (await page.getByRole('button', { name: 'Load more', exact: true }).count()) {
      await page.getByRole('button', { name: 'Load more', exact: true }).click();
      await expect.poll(() => page.getByTestId('connected-student-card').count()).toBeGreaterThanOrEqual(before);
      const labels = await page.getByRole('button', { name: /View .*'s profile/ }).evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label')));
      expect(new Set(labels).size).toBe(labels.length);
    }
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByText(/LOADED STUDENT/)).toBeVisible();

    const axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations, JSON.stringify(axe.violations)).toEqual([]);
    await logout(page);
    await expect(page.getByRole('button', { name: 'Sign in to local emulator', exact: true })).toBeVisible();
    console.log(`Connected Discover browser checks passed${firstLabel ? ` (${firstLabel})` : ''}.`);
  } catch (error) {
    if (typeof page !== 'undefined') {
      await page.screenshot({ path: 'qa/discovery-connected-failure.png', fullPage: true }).catch(() => undefined);
      console.error(JSON.stringify({ url: page.url(), text: (await page.locator('body').innerText().catch(() => '')).slice(0, 4000), browserErrors }));
    }
    throw error;
  } finally {
    server.kill();
    await cleanupFixture();
    if (context) await context.close();
    if (browser) await browser.close();
  }
})().catch((error) => { console.error(error.stack || error.message); process.exitCode = 1; });
