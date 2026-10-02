import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { deleteApp, initializeApp } from 'firebase/app';
import {
  connectAuthEmulator,
  createUserWithEmailAndPassword,
  initializeAuth,
  inMemoryPersistence,
  onAuthStateChanged,
  signOut,
} from 'firebase/auth';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const routingFile = path.resolve(here, '..', 'src', 'services', 'firebase', 'authRouting.ts');
const routingCode = require('@babel/core').transformSync(readFileSync(routingFile, 'utf8'), {
  filename: routingFile,
  plugins: [require('@babel/plugin-transform-typescript'), require('@babel/plugin-transform-modules-commonjs')],
}).code;
const routingModule = { exports: {} };
new Function('module', 'exports', routingCode)(routingModule, routingModule.exports);
const { resolveAuthDestination } = routingModule.exports;

const projectId = 'demo-vibecheck-local';
const app = initializeApp({
  apiKey: 'demo-fake-api-key',
  authDomain: `${projectId}.firebaseapp.com`,
  projectId,
  appId: '1:123456789:web:demo',
}, `auth-emulator-${Date.now()}`);
const auth = initializeAuth(app, { persistence: inMemoryPersistence });

before(() => connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }));
after(async () => {
  await signOut(auth).catch(() => undefined);
  await deleteApp(app);
});

function waitForAuthState(matches) {
  return new Promise((resolve, reject) => {
    let unsubscribe = () => undefined;
    const timer = setTimeout(() => {
      unsubscribe();
      reject(new Error('Auth emulator state observer timed out.'));
    }, 5000);
    unsubscribe = onAuthStateChanged(auth, (user) => {
      if (!matches(user)) return;
      clearTimeout(timer);
      unsubscribe();
      resolve(user);
    }, reject);
  });
}

test('Auth emulator reports an active session to a late observer and logout returns signed out', async () => {
  const created = await createUserWithEmailAndPassword(auth, `emulator-${Date.now()}@example.test`, 'local-only-password');
  const restoredUser = await waitForAuthState((user) => user?.uid === created.user.uid);
  assert.equal(restoredUser?.uid, created.user.uid);
  assert.equal(restoredUser?.emailVerified, false);

  const signedIn = {
    mode: 'emulator',
    phase: 'collegeSelection',
    session: { uid: restoredUser.uid, email: restoredUser.email, firebaseEmailVerified: restoredUser.emailVerified },
    membership: null,
  };
  assert.equal(resolveAuthDestination(signedIn), 'EntryColleges');

  const signedOut = waitForAuthState((user) => user === null);
  await signOut(auth);
  assert.equal(await signedOut, null);
  assert.equal(resolveAuthDestination({ ...signedIn, phase: 'signedOut', session: null }), 'EntrySignIn');
});
