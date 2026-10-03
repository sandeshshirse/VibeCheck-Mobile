const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const babel = require('@babel/core');

const file = path.join(__dirname, '..', 'src', 'services', 'firebase', 'runtimeConfig.ts');
const source = fs.readFileSync(file, 'utf8');
const clientSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'services', 'firebase', 'firebaseClient.ts'), 'utf8');
const sessionSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'services', 'firebase', 'FirebaseSession.tsx'), 'utf8');
const repositorySource = fs.readFileSync(path.join(__dirname, '..', 'src', 'services', 'firebase', 'profileRepository.ts'), 'utf8');
const compiled = babel.transformSync(source, {
  filename: file,
  plugins: [
    require('@babel/plugin-transform-typescript'),
    require('@babel/plugin-transform-modules-commonjs'),
  ],
}).code;
const moduleWrapper = { exports: {} };
new Function('module', 'exports', compiled)(moduleWrapper, moduleWrapper.exports);
const { FirebaseConfigurationError, resolveFirebaseRuntimeConfig } = moduleWrapper.exports;

const complete = {
  projectId: 'vibecheck-dev-1404',
  apiKey: 'local-test-key',
  appId: 'local-test-app',
  authDomain: 'vibecheck-dev-1404.firebaseapp.com',
  messagingSenderId: '123456',
};

test('missing mode fails clearly instead of choosing a remote project', () => {
  assert.throws(() => resolveFirebaseRuntimeConfig({}), FirebaseConfigurationError);
});

test('preview is an isolated mode and does not need Firebase credentials', () => {
  assert.deepEqual(resolveFirebaseRuntimeConfig({ mode: 'preview' }), { mode: 'preview' });
});

test('emulator mode requires a demo project, host and complete client config', () => {
  assert.throws(
    () => resolveFirebaseRuntimeConfig({ mode: 'emulator', ...complete }),
    /demo-\*/,
  );
  assert.throws(
    () => resolveFirebaseRuntimeConfig({ mode: 'emulator', projectId: 'demo-local' }),
    /EMULATOR_HOST/,
  );
  assert.deepEqual(
    resolveFirebaseRuntimeConfig({
      mode: 'emulator',
      ...complete,
      projectId: 'demo-vibecheck-local',
      emulatorHost: '127.0.0.1',
    }),
    {
      mode: 'emulator',
      projectId: 'demo-vibecheck-local',
      emulatorHost: '127.0.0.1',
      client: { ...complete, projectId: 'demo-vibecheck-local', storageBucket: undefined },
      authPort: 9099,
      firestorePort: 8080,
    },
  );
});

test('development mode requires full project configuration and rejects demo IDs', () => {
  assert.throws(
    () => resolveFirebaseRuntimeConfig({ mode: 'development', projectId: complete.projectId }),
    /API_KEY/,
  );
  assert.throws(
    () => resolveFirebaseRuntimeConfig({ mode: 'development', ...complete, projectId: 'demo-local' }),
    /not an emulator demo project/,
  );
  const config = resolveFirebaseRuntimeConfig({ mode: 'development', ...complete });
  assert.equal(config.mode, 'development');
  assert.equal(config.client.projectId, 'vibecheck-dev-1404');
});

test('runtime adapters read the public client variable names used in the local and EAS development config', () => {
  for (const variable of [
    'EXPO_PUBLIC_FIREBASE_MODE',
    'EXPO_PUBLIC_FIREBASE_PROJECT_ID',
    'EXPO_PUBLIC_FIREBASE_API_KEY',
    'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN',
    'EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET',
    'EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
    'EXPO_PUBLIC_FIREBASE_APP_ID',
  ]) {
    assert.match(clientSource, new RegExp(`process\\.env\\.${variable}`), `${variable} is read by Firebase client config`);
    assert.match(sessionSource, new RegExp(`process\\.env\\.${variable}`), `${variable} is read by auth session config`);
  }
  assert.match(sessionSource, /process\.env\.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID/);
  const template = fs.readFileSync(path.join(__dirname, '..', '.env.example'), 'utf8');
  assert.match(template, /^EXPO_PUBLIC_FIREBASE_MODE=preview$/m);
  for (const variable of [
    'EXPO_PUBLIC_FIREBASE_PROJECT_ID',
    'EXPO_PUBLIC_FIREBASE_API_KEY',
    'EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN',
    'EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET',
    'EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
    'EXPO_PUBLIC_FIREBASE_APP_ID',
    'EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID',
  ]) assert.match(template, new RegExp(`^${variable}=$`, 'm'), `${variable} stays a blank template`);
});

test('development project selection is logged safely, checked against cached Firebase apps, and never connects to emulators', () => {
  assert.match(clientSource, /app\.options\.projectId !== config\.client\.projectId/);
  assert.match(clientSource, /`\$\{config\.mode\} project=\$\{config\.client\.projectId\}`/);
  assert.match(clientSource, /console\.info\(`\[VibeCheck Firebase\]/);
  assert.match(clientSource, /if \(config\.mode === 'emulator'\)\s*\{/);
  assert.match(clientSource, /if \(config\.mode === 'emulator'\)[\s\S]*connectFirestoreEmulator/);
  assert.match(repositorySource, /if \(!snapshot\.exists\(\)\) return null/);
});
