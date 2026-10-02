const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const babel = require('@babel/core');

const file = path.join(__dirname, '..', 'src', 'services', 'firebase', 'authRouting.ts');
const compiled = babel.transformSync(fs.readFileSync(file, 'utf8'), {
  filename: file,
  plugins: [require('@babel/plugin-transform-typescript'), require('@babel/plugin-transform-modules-commonjs')],
}).code;
const moduleWrapper = { exports: {} };
new Function('module', 'exports', compiled)(moduleWrapper, moduleWrapper.exports);
const { resolveAuthDestination } = moduleWrapper.exports;

const base = { mode: 'emulator', session: { uid: 'student-1' }, membership: null };
test('Firebase gate covers restore, sign-in, college selection and all membership states', () => {
  assert.equal(resolveAuthDestination({ ...base, phase: 'initializing' }), 'AuthLoading');
  assert.equal(resolveAuthDestination({ ...base, phase: 'signedOut', session: null }), 'EntrySignIn');
  assert.equal(resolveAuthDestination({ ...base, phase: 'collegeSelection' }), 'EntryColleges');
  assert.equal(resolveAuthDestination({ ...base, phase: 'pending', membership: { status: 'pending', role: 'student' } }), 'EntryPending');
  assert.equal(resolveAuthDestination({ ...base, phase: 'rejected', membership: { status: 'rejected', role: 'student' } }), 'EntryRejected');
  assert.equal(resolveAuthDestination({ ...base, phase: 'approved', membership: { status: 'approved', role: 'student' } }), 'StudentTabs');
  assert.equal(resolveAuthDestination({ ...base, phase: 'approved', membership: { status: 'approved', role: 'vp' } }), 'VPDashboard');
});

test('preview remains separate and malformed config never opens protected screens', () => {
  assert.equal(resolveAuthDestination({ ...base, mode: 'preview', phase: 'approved' }), 'Preview');
  assert.equal(resolveAuthDestination({ ...base, mode: 'error', phase: 'error' }), 'EntrySignIn');
});

test('an authenticated membership lookup error returns to college selection where retry and sign-out exist', () => {
  assert.equal(resolveAuthDestination({ ...base, phase: 'error' }), 'EntryColleges');
  assert.equal(resolveAuthDestination({ ...base, phase: 'error', session: null }), 'EntrySignIn');
});
