const { spawnSync } = require('node:child_process');
const path = require('node:path');

if (!process.env.CHROMIUM_PATH) throw new Error('Set CHROMIUM_PATH to the installed Playwright Chromium executable.');
// Always build the app tested by this runner in demo emulator mode, overriding
// the ignored development .env.local without modifying it.
const emulatorEnvironment = {
  ...process.env, DEBUG: '', FUNCTIONS_DISCOVERY_TIMEOUT: '60000',
  EXPO_PUBLIC_FIREBASE_MODE: 'emulator',
  EXPO_PUBLIC_FIREBASE_PROJECT_ID: 'demo-vibecheck-local',
  EXPO_PUBLIC_FIREBASE_EMULATOR_HOST: '127.0.0.1',
  EXPO_PUBLIC_FIREBASE_API_KEY: 'demo-local-api-key',
  EXPO_PUBLIC_FIREBASE_APP_ID: '1:000000000000:web:localdemo',
  EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: 'demo-vibecheck-local.firebaseapp.com',
  EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET: 'demo-vibecheck-local.appspot.com',
  EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: '000000000000',
  EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: '',
};
const mobileDirectory = path.resolve(__dirname, '..');
const exported = spawnSync(process.execPath, [path.resolve(mobileDirectory, 'node_modules/expo/bin/cli'), 'export', '--platform', 'web'], {
  cwd: mobileDirectory, env: emulatorEnvironment, stdio: 'inherit',
});
if (exported.error) throw exported.error;
if (exported.status !== 0) process.exit(exported.status ?? 1);
const firebaseCli = path.resolve(__dirname, '../node_modules/firebase-tools/lib/bin/firebase.js');
const command = 'node --test --test-concurrency=1 ../../backend/functions/test/onboarding-emulator.test.mjs ../../backend/functions/test/student-setup-emulator.test.mjs && node --test tests/firebase-rules.test.mjs && node ../../backend/functions/scripts/seed-local-onboarding.cjs --reset-student && node tests/onboarding-app-emulator.cjs';
const result = spawnSync(process.execPath, [firebaseCli, 'emulators:exec', '--log-verbosity', 'QUIET', '--project', 'demo-vibecheck-local', '--only', 'auth,firestore,functions', command], {
  cwd: path.resolve(__dirname, '..'),
  env: emulatorEnvironment,
  stdio: 'inherit',
});

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
