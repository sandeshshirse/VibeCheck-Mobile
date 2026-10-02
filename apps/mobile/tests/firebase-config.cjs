const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const babel = require('@babel/core');

const file = path.join(__dirname, '..', 'src', 'services', 'firebase', 'runtimeConfig.ts');
const source = fs.readFileSync(file, 'utf8');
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
