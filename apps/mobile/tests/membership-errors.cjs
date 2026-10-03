const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const babel = require('@babel/core');

const helperPath = path.join(__dirname, '..', 'src', 'services', 'firebase', 'membershipErrors.ts');
const compiled = babel.transformSync(fs.readFileSync(helperPath, 'utf8'), {
  filename: helperPath,
  plugins: [require('@babel/plugin-transform-typescript'), require('@babel/plugin-transform-modules-commonjs')],
}).code;
const moduleWrapper = { exports: {} };
new Function('module', 'exports', compiled)(moduleWrapper, moduleWrapper.exports);
const { classifyMembershipFailure } = moduleWrapper.exports;

test('Firestore unavailable and offline errors have a retryable network explanation', () => {
  assert.equal(classifyMembershipFailure(Object.assign(new Error('Failed to get document because the client is offline.'), { code: 'unavailable' })).kind, 'offline');
  assert.match(classifyMembershipFailure(Object.assign(new Error('offline'), { code: 'unavailable' })).message, /Check your connection.*retry/);
});

test('permission-denied is not confused with an offline membership lookup', () => {
  const failure = classifyMembershipFailure(Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' }));
  assert.equal(failure.kind, 'permissionDenied');
  assert.match(failure.message, /denied access/);
});

test('Firestore API and missing database setup errors are distinct from a missing member document', () => {
  const apiDisabled = classifyMembershipFailure(Object.assign(new Error('Cloud Firestore API has not been used in project test before or it is disabled.'), { code: 'permission-denied' }));
  const databaseMissing = classifyMembershipFailure(Object.assign(new Error('The database does not exist for this project.'), { code: 'failed-precondition' }));
  const databaseNotFound = classifyMembershipFailure(Object.assign(new Error('Database not found.'), { code: 'not-found' }));
  assert.equal(apiDisabled.kind, 'databaseSetup');
  assert.equal(databaseMissing.kind, 'databaseSetup');
  assert.equal(databaseNotFound.kind, 'databaseSetup');
  const repository = fs.readFileSync(path.join(__dirname, '..', 'src', 'services', 'firebase', 'profileRepository.ts'), 'utf8');
  assert.match(repository, /if \(!snapshot\.exists\(\)\) return null/);
});

test('unclassified membership failures remain closed and explain retry/sign-out', () => {
  const failure = classifyMembershipFailure(new Error('unexpected error'));
  assert.equal(failure.kind, 'unknown');
  assert.match(failure.message, /Retry.*sign out/);
});
