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
const routingSource = fs.readFileSync(file, 'utf8');
const appSource = fs.readFileSync(path.join(__dirname, '..', 'App.tsx'), 'utf8');
const sessionSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'services', 'firebase', 'FirebaseSession.tsx'), 'utf8');
const authServiceSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'services', 'firebase', 'authService.ts'), 'utf8');
const collegeSource = fs.readFileSync(path.join(__dirname, '..', 'src', 'features', 'onboarding', 'screens', 'EntryScreens.tsx'), 'utf8');

const base = { mode: 'emulator', session: { uid: 'student-1' }, membership: null };
test('Firebase gate covers restore, sign-in, college selection and all membership states', () => {
  assert.equal(resolveAuthDestination({ ...base, phase: 'initializing' }), 'AuthLoading');
  assert.equal(resolveAuthDestination({ ...base, phase: 'signedOut', session: null }), 'EntrySignIn');
  assert.equal(resolveAuthDestination({ ...base, phase: 'collegeSelection' }), 'EntryColleges');
  assert.equal(resolveAuthDestination({ ...base, phase: 'collegeSelection', session: null }), 'EntrySignIn');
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

test('membership loading errors and malformed records fail closed', () => {
  assert.equal(resolveAuthDestination({ ...base, phase: 'approved', membership: null }), 'EntryColleges');
  assert.equal(resolveAuthDestination({ ...base, phase: 'approved', membership: { status: 'pending', role: 'student' } }), 'EntryColleges');
  assert.equal(resolveAuthDestination({ ...base, phase: 'approved', membership: { status: 'approved', role: 'admin' } }), 'EntryColleges');
  assert.equal(resolveAuthDestination({ ...base, phase: 'pending', membership: null }), 'EntryColleges');
  assert.equal(resolveAuthDestination({ ...base, phase: 'rejected', membership: { status: 'pending', role: 'student' } }), 'EntryColleges');
  assert.equal(resolveAuthDestination({ ...base, phase: 'approved', session: null, membership: { status: 'approved', role: 'student' } }), 'EntrySignIn');
});

test('preview cannot be inferred from development mode or membership-shaped local state', () => {
  assert.equal(resolveAuthDestination({ ...base, mode: 'development', phase: 'approved', membership: null }), 'EntryColleges');
  assert.equal(resolveAuthDestination({ ...base, mode: 'emulator', phase: 'collegeSelection', membership: { status: 'approved', role: 'student' } }), 'EntryColleges');
});

test('account changes remount feature state and navigation history', () => {
  assert.match(appSource, /key=\{auth\.session\?\.uid \?\? "signed-out"\}/);
  assert.match(appSource, /<NavigationContainer[\s\S]*?<RootNavigation \/>/);
  assert.match(appSource, /<RootStack\.Navigator\s+key=\{destination\}/);
  assert.match(sessionSource, /memberUnsubscribe\.current\?\.\(\)/);
  assert.match(sessionSource, /clearLocalAccountState\(\)/);
  assert.match(sessionSource, /AsyncStorage\.multiRemove\(appKeys\)/);
});

test('membership errors preserve the signed-in session and keep the college picker mounted', () => {
  const start = sessionSource.indexOf('const selectCollege = useCallback');
  const end = sessionSource.indexOf('const retryMembership', start);
  const selection = sessionSource.slice(start, end);
  assert.match(selection, /phase: 'collegeSelection'/);
  assert.doesNotMatch(selection, /phase: 'checkingMembership'/);
  assert.match(selection, /classifyMembershipFailure\(error\)/);
  assert.match(sessionSource, /phase: 'collegeSelection',[\s\S]{0,180}selectedCollegeId: collegeId/);
  assert.match(collegeSource, /Retry membership check/);
  assert.match(collegeSource, /auth\.signOut\(\)/);
  assert.match(appSource, /<FirebaseSessionProvider>[\s\S]*<AccountNavigationState\s*\/>[\s\S]*<\/FirebaseSessionProvider>/);
  assert.doesNotMatch(appSource, /<FirebaseSessionProvider[^>]*key=/);
});

test('college selection requires a Firebase session and identifies the active account', () => {
  assert.match(authServiceSource, /onAuthStateChanged\([\s\S]*?onSession\(toSession\(user\)\)/);
  assert.match(collegeSource, /Signed in as \{auth\.session\?\.email/);
  assert.match(collegeSource, /Google sign-in confirms this account; college verification and membership approval are separate/);
  assert.match(collegeSource, /if \(auth\.mode !== "preview"\)/);
  assert.match(routingSource, /!snapshot\.session/);
});

test('local college request and VP decision preview stay outside Firebase membership routing', () => {
  const pendingStart = collegeSource.indexOf('export function EntryPendingScreen');
  const pendingEnd = collegeSource.indexOf('export function EntryRejectedScreen', pendingStart);
  const pending = collegeSource.slice(pendingStart, pendingEnd);
  assert.ok(pending.indexOf('if (auth.mode !== "preview")') < pending.indexOf('Local VP review preview'));
  assert.match(pending, /ID is never uploaded or saved/);
  assert.match(pending, /do not create Firebase membership/);
  assert.match(pending, /reviewDecision: "approved"/);
  assert.match(pending, /reviewDecision: "rejected"/);
  assert.match(sessionSource, /Client has no membership write API|readCollegeMembership/);
});
