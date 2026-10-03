const { spawnSync } = require('node:child_process');
const path = require('node:path');

const firebaseCli = path.resolve(__dirname, '../node_modules/firebase-tools/lib/bin/firebase.js');
const result = spawnSync(process.execPath, [
  firebaseCli,
  'emulators:exec',
  '--log-verbosity', 'QUIET',
  '--project', 'demo-vibecheck-local',
  '--only', 'auth,firestore,functions',
  'node --test ../../backend/functions/test/onboarding-emulator.test.mjs',
], {
  cwd: path.resolve(__dirname, '..'),
  env: { ...process.env, FUNCTIONS_DISCOVERY_TIMEOUT: '60000' },
  stdio: 'inherit',
});

if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
