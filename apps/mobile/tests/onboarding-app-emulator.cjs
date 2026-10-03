const { chromium, expect: baseExpect } = require('@playwright/test');
const { spawn } = require('node:child_process');

const server = spawn('python', ['-m', 'http.server', '8098', '--directory', 'dist', '--bind', '127.0.0.1'], { stdio: 'ignore' });
const expect = baseExpect.configure({ timeout: 90000 });
const password = 'VibeCheckLocal-2026!'; // Emulator-only test fixture; never used by development mode.
const student = { email: 'student@demo.vibecheck.test', password };
const vp = { email: 'vp@demo.vibecheck.test', password };

async function signIn(page, account) {
  await expect(page.getByRole('button', { name: 'Sign in with Google', exact: true })).toBeVisible({ timeout: 15000 });
  await page.getByLabel('Test account email', { exact: true }).fill(account.email);
  await page.getByLabel('Test account password', { exact: true }).fill(account.password);
  await page.getByRole('button', { name: 'Sign in to local emulator', exact: true }).click();
}

async function apply(page, name, number) {
  const collegeAction = page.getByRole('button', { name: 'Apply to DEMO CAMPUS', exact: true });
  if (await page.getByRole('heading', { name: 'CHOOSE YOUR COLLEGE' }).count()) {
    await expect(collegeAction).toBeVisible({ timeout: 30000 });
    console.log(`Selecting demo campus for ${name}.`);
    await collegeAction.click();
  }
  await expect(page.getByRole('heading', { name: 'VERIFY YOUR ID' })).toBeVisible({ timeout: 30000 });
  await expect(page.getByRole('button', { name: 'Use fictional synthetic ID fixture', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Use fictional synthetic ID fixture', exact: true }).click();
  await page.getByRole('button', { name: 'Review ID & details', exact: true }).click();
  await page.getByLabel('Full legal name', { exact: true }).fill(name);
  await page.getByLabel('Phone number', { exact: true }).fill('9000000123');
  await page.getByLabel('Roll / student number', { exact: true }).fill(number);
  await page.getByLabel('Branch / course', { exact: true }).fill('Computer Science');
  await page.getByRole('button', { name: 'Allow admin review of these details', exact: true }).click();
  const submit = page.getByRole('button', { name: /submit college application|resubmit application/i });
  await submit.click();
  await expect(page.getByRole('heading', { name: 'PENDING APPROVAL' })).toBeVisible({ timeout: 20000 });
}

(async () => {
  let browser;
  let studentPage;
  let vpPage;
  try {
    if (process.env.GCLOUD_PROJECT !== 'demo-vibecheck-local') throw new Error('Refusing app integration tests outside demo-vibecheck-local.');
    await new Promise((resolve) => setTimeout(resolve, 500));
    browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH, headless: true, args: ['--no-sandbox', '--disable-gpu', '--disable-software-rasterizer'] });
    const studentContext = await browser.newContext({ viewport: { width: 390, height: 1000 } });
    const vpContext = await browser.newContext({ viewport: { width: 390, height: 1000 } });
    studentPage = await studentContext.newPage();
    vpPage = await vpContext.newPage();
    const errors = [];
    studentPage.on('pageerror', (error) => errors.push(error.message));
    vpPage.on('pageerror', (error) => errors.push(error.message));
    for (const [label, page] of [['student', studentPage], ['VP', vpPage]]) {
      const starts = new Map();
      page.on('request', (request) => {
        if (request.url().includes(':5001/demo-vibecheck-local/us-central1/')) starts.set(request, Date.now());
      });
      page.on('response', (response) => {
        const started = starts.get(response.request());
        if (started) console.log(`${label} callable ${new URL(response.url()).pathname.split('/').pop()}: HTTP ${response.status()} after ${Date.now() - started}ms`);
      });
    }

    await studentPage.goto('http://127.0.0.1:8098');
    await signIn(studentPage, student);
    await expect(studentPage.getByRole('heading', { name: 'CHOOSE YOUR COLLEGE' })).toBeVisible();
    await apply(studentPage, 'Synthetic Student', 'DEMO-APP-001');
    await studentPage.reload();
    await expect(studentPage.getByRole('heading', { name: 'PENDING APPROVAL' })).toBeVisible();

    await vpPage.goto('http://127.0.0.1:8098');
    await signIn(vpPage, vp);
    await expect(vpPage.getByRole('heading', { name: 'CHOOSE YOUR COLLEGE' })).toBeVisible();
    await vpPage.getByRole('button', { name: 'Apply to DEMO CAMPUS', exact: true }).click();
    await expect(vpPage.getByRole('heading', { name: 'YOUR COLLEGE REVIEW' })).toBeVisible();
    let interruptQueue = true;
    await vpPage.route('**/us-central1/listPendingEnrollments', (route) => {
      if (interruptQueue) { interruptQueue = false; return route.abort('failed'); }
      return route.continue();
    });
    await vpPage.getByRole('button', { name: 'Review college applications', exact: true }).click();
    await expect(vpPage.getByRole('heading', { name: 'COLLEGE APPLICATIONS' })).toBeVisible();
    await expect(vpPage.getByRole('alert')).toContainText('local onboarding service could not be reached');
    await vpPage.getByRole('button', { name: 'Refresh application queue', exact: true }).click();
    await expect(vpPage.getByText('Synthetic Student', { exact: true })).toBeVisible();
    await vpPage.getByLabel('Rejection reason for Synthetic Student', { exact: true }).fill('Synthetic details need correction.');
    await vpPage.getByRole('button', { name: 'Reject application', exact: true }).click();

    await expect(studentPage.getByRole('heading', { name: 'MEMBERSHIP NOT APPROVED' })).toBeVisible({ timeout: 30000 });
    await studentPage.reload();
    await expect(studentPage.getByRole('heading', { name: 'MEMBERSHIP NOT APPROVED' })).toBeVisible();
    await expect(studentPage.getByText('Review reason: Synthetic details need correction.', { exact: true })).toBeVisible();
    await studentPage.getByRole('button', { name: 'Correct details and resubmit', exact: true }).click();
    await apply(studentPage, 'Synthetic Student Updated', 'DEMO-APP-002');
    await vpPage.getByRole('button', { name: 'Refresh application queue', exact: true }).click();
    await expect(vpPage.getByText('Synthetic Student Updated', { exact: true })).toBeVisible();
    await vpPage.getByRole('button', { name: 'Approve application', exact: true }).click();
    await expect(studentPage.getByLabel('Home tab')).toBeVisible({ timeout: 10000 });

    await vpPage.getByRole('button', { name: 'Back to VP dashboard', exact: true }).click();
    await vpPage.getByRole('button', { name: 'Sign out of local VP account', exact: true }).click();
    await expect(vpPage.getByRole('button', { name: 'Sign in to local emulator', exact: true })).toBeVisible();
    await expect(vpPage.getByLabel('Test account email', { exact: true })).toHaveValue('');
    expect(await vpPage.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('vibecheck.')))).toEqual([]);
    await signIn(vpPage, student);
    await expect(vpPage.getByRole('heading', { name: 'CHOOSE YOUR COLLEGE' })).toBeVisible();
    await vpPage.getByRole('button', { name: 'Apply to DEMO CAMPUS', exact: true }).click();
    await expect(vpPage.getByLabel('Home tab')).toBeVisible();
    expect(errors).toEqual([]);
    console.log('App emulator integration passed: submit → pending → VP reject → resubmit → VP approve → student access; logout/account switch cleared screen state.');
  } catch (error) {
    console.error(error);
    console.error('Student screen:', await studentPage?.locator('body').innerText().catch(() => 'unavailable'));
    console.error('VP screen:', await vpPage?.locator('body').innerText().catch(() => 'unavailable'));
    process.exitCode = 1;
  } finally {
    await browser?.close();
    server.kill();
  }
})();
