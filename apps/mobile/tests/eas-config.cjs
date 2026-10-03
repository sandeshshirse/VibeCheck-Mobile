const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');

const read = (file) => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const app = JSON.parse(read('app.json')).expo;
const eas = JSON.parse(read('eas.json'));
const pkg = JSON.parse(read('package.json'));
const ignored = read('.easignore');
const rootIgnored = fs.readFileSync(path.join(__dirname, '..', '..', '..', '.easignore'), 'utf8');
const appConfig = read('app.config.js');

test('Android package is a distinct development identifier pending Firebase registration', () => {
  assert.equal(app.android.package, 'com.vibecheck.app.dev');
  assert.match(app.android.package, /\.dev$/);
  assert.equal(app.slug, 'vibecheck-profile');
  assert.equal(app.owner, 'sandeshshirse222');
  assert.equal(app.extra?.eas?.projectId, '4cec0274-6a73-4f0c-864e-4b5987c93aa3');
});

test('development EAS profile produces an internally installable APK with a dev client', () => {
  assert.equal(eas.build.development.developmentClient, true);
  assert.equal(eas.build.development.distribution, 'internal');
  assert.equal(eas.build.development.android.buildType, 'apk');
  assert.equal(eas.build.development.environment, 'development');
  assert.ok(pkg.dependencies['expo-dev-client']);
});

test('EAS archive keeps build inputs and excludes local credentials and generated output', () => {
  for (const entry of ['node_modules/', '.expo/', 'dist/', '.env', '.env.*', 'google-services.json', 'credentials.json', '*.jks', '*.keystore', '*.key', '*.p8', '*.pem', '*-service-account*.json']) {
    assert.ok(ignored.split(/\r?\n/).includes(entry), `expected .easignore to contain ${entry}`);
  }
  for (const file of ['app.json', 'app.config.js', 'eas.json', 'package.json', 'package-lock.json', 'src/', 'assets/']) {
    assert.ok(!ignored.split(/\r?\n/).includes(file), `build input ${file} must not be ignored`);
  }
  assert.match(ignored, /!\.env\.example/);
  for (const entry of ['.git', '/.git/**', '**/.git/**', '**/node_modules/', '**/.expo/', '**/dist/', '**/.env', '**/.env.*', '!**/.env.example', '**/google-services.json', '**/credentials.json', '**/*-service-account*.json', '**/*.jks', '**/*.keystore', '**/*.p12', '**/*.pfx', '**/*.key', '**/*.p8', '**/*.pem', '**/*.mobileprovision']) {
    assert.ok(rootIgnored.split(/\r?\n/).includes(entry), `expected repository .easignore to contain ${entry}`);
  }
  for (const entry of ['apps/mobile/src/', 'apps/mobile/assets/', 'apps/mobile/app.json', 'apps/mobile/eas.json', 'apps/mobile/package.json', 'apps/mobile/package-lock.json']) {
    assert.ok(!rootIgnored.split(/\r?\n/).includes(entry), `app build input ${entry} must not be ignored`);
  }
  const gitIgnored = read('.gitignore');
  for (const entry of ['.env.*', 'google-services.json', 'credentials.json', '*.jks', '*.keystore', '*.p12', '*.key', '*.p8', '*.pem', '*-service-account*.json']) {
    assert.ok(gitIgnored.split(/\r?\n/).includes(entry), `expected .gitignore to contain ${entry}`);
  }
  assert.match(gitIgnored, /!\.env\.example/);
  assert.match(rootIgnored, /!\*\*\/\.env\.example/);
  assert.match(appConfig, /process\.env\.GOOGLE_SERVICES_JSON/);
  assert.match(pkg.scripts['test:firebase-auth'], /--project demo-vibecheck-local/);
  assert.match(pkg.scripts['test:firebase-rules'], /--project demo-vibecheck-local/);
});

test('native Google sign-in plugin is included and Firebase file path is injected at build time', () => {
  const original = process.env.GOOGLE_SERVICES_JSON;
  try {
    delete process.env.GOOGLE_SERVICES_JSON;
    const baseConfig = {
      slug: 'vibecheck-profile',
      owner: 'sandeshshirse222',
      extra: { eas: { projectId: '4cec0274-6a73-4f0c-864e-4b5987c93aa3' } },
      plugins: [],
      android: { package: 'com.vibecheck.app.dev' },
    };
    const config = require('../app.config.js')({ config: baseConfig });
    assert.equal(config.slug, baseConfig.slug);
    assert.equal(config.owner, baseConfig.owner);
    assert.deepEqual(config.extra, baseConfig.extra);
    assert.equal(config.android.package, baseConfig.android.package);
    assert.ok(config.plugins.some((plugin) => Array.isArray(plugin)
      ? plugin[0] === '@react-native-google-signin/google-signin'
      : plugin === '@react-native-google-signin/google-signin'));
    assert.equal(config.android.googleServicesFile, undefined);
    process.env.GOOGLE_SERVICES_JSON = 'C:/eas-secrets/google-services.json';
    const configured = require('../app.config.js')({ config: baseConfig });
    assert.equal(configured.android.googleServicesFile, 'C:/eas-secrets/google-services.json');
  } finally {
    if (original === undefined) delete process.env.GOOGLE_SERVICES_JSON;
    else process.env.GOOGLE_SERVICES_JSON = original;
  }
});
