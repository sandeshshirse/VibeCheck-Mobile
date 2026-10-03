import assert from 'node:assert/strict';
import { before, beforeEach, after, test } from 'node:test';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { initializeApp, deleteApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');
const catalogue = require('../src/intro-vibe.json');
const { summaryFor } = require('../src/student-setup.cjs');
const project = 'demo-vibecheck-local';
assert.equal(process.env.GCLOUD_PROJECT, project);
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080');
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099');
const app = initializeApp({ projectId: project }, 'student-setup-tests');
const db = getFirestore(app), auth = getAuth(app);
let serial = 0;
before(() => assert.deepEqual(catalogue, JSON.parse(readFileSync(new URL('../../../apps/mobile/src/features/onboarding/data/intro-vibe.json', import.meta.url), 'utf8'))));
beforeEach(async () => { serial++; await Promise.all([db.recursiveDelete(db.collection('usernames')), db.recursiveDelete(db.collection('colleges'))]); });
after(() => deleteApp(app));
async function user(college = 'north', status = 'approved', role = 'student') {
  const created = await auth.createUser({ email: `setup-${serial}-${Math.random().toString(36).slice(2)}@demo.vibecheck.test`, password: 'SyntheticLocal-2026!' });
  await db.doc(`colleges/${college}/members/${created.uid}`).set({ uid: created.uid, collegeId: college, status, role });
  const response = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: created.email, password: 'SyntheticLocal-2026!', returnSecureToken: true }) });
  return { uid: created.uid, token: (await response.json()).idToken, college };
}
async function call(name, user, data) {
  const response = await fetch(`http://127.0.0.1:5001/${project}/us-central1/${name}`, { method: 'POST', headers: { 'content-type': 'application/json', ...(user ? { authorization: `Bearer ${user.token}` } : {}) }, body: JSON.stringify({ data }) });
  const body = await response.json();
  if (body.error) { const error = new Error(body.error.message); error.code = body.error.status; throw error; }
  assert.ok(response.ok); return body.result;
}
const profile = (collegeId = 'north', username = 'campusfriend') => ({ collegeId, username, displayName: 'Fictional Friend', bio: 'Synthetic bio', avatar: 2 });
test('authentication, membership scope, role, validation and private/public separation', async () => {
  await assert.rejects(call('saveStudentProfile', null, profile()), (e) => e.code === 'UNAUTHENTICATED');
  const pending = await user('north', 'pending'), vp = await user('north', 'approved', 'vp'), student = await user();
  for (const denied of [pending, vp]) await assert.rejects(call('saveStudentProfile', denied, profile()), (e) => e.code === 'PERMISSION_DENIED');
  await assert.rejects(call('saveStudentProfile', student, profile('south')), (e) => e.code === 'PERMISSION_DENIED');
  for (const invalid of [{ username: 'Upper_Name' }, { avatar: 9 }, { email: 'private@example.test' }, { phone: '9000000123' }, { bio: 'x'.repeat(141) }]) await assert.rejects(call('saveStudentProfile', student, { ...profile(), ...invalid }), (e) => e.code === 'INVALID_ARGUMENT');
  await call('saveStudentProfile', student, profile());
  const publicData = (await db.doc(`colleges/north/publicProfiles/${student.uid}`).get()).data();
  assert.deepEqual(Object.keys(publicData).sort(), ['avatar', 'bio', 'displayName', 'sharedTraits', 'updatedAt', 'username']);
  assert.deepEqual(publicData.sharedTraits, []);
});
test('global username reservation is atomic across colleges; retries are idempotent', async () => {
  const a = await user(), b = await user('south');
  const results = await Promise.allSettled([call('saveStudentProfile', a, profile()), call('saveStudentProfile', b, profile('south'))]);
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  assert.equal(results.find((r) => r.status === 'rejected').reason.code, 'ALREADY_EXISTS');
  const winner = results[0].status === 'fulfilled' ? a : b;
  await call('saveStudentProfile', winner, profile(winner.college));
  assert.equal((await db.doc('usernames/campusfriend').get()).get('uid'), winner.uid);
});
test('private answers validate IDs/options/revisions; summary and completion are versioned and deterministic', async () => {
  const student = await user(); await call('saveStudentProfile', student, profile());
  const answer = (i, revision = i) => ({ collegeId: 'north', version: catalogue.version, questionId: catalogue.questions[i].id, optionId: catalogue.questions[i].options[0].id, expectedRevision: revision });
  await assert.rejects(call('saveIntroVibeAnswer', student, { ...answer(0), optionId: 'invented' }), (e) => e.code === 'INVALID_ARGUMENT');
  await assert.rejects(call('saveIntroVibeAnswer', student, { ...answer(0), version: 'wrong' }), (e) => e.code === 'INVALID_ARGUMENT');
  await assert.rejects(call('saveIntroVibeAnswer', student, answer(2, 0)), (e) => e.code === 'FAILED_PRECONDITION');
  await assert.rejects(call('completeIntroVibe', student, { collegeId: 'north', version: catalogue.version }), (e) => e.code === 'FAILED_PRECONDITION');
  for (let i = 0; i < 6; i++) await call('saveIntroVibeAnswer', student, answer(i));
  await call('saveIntroVibeAnswer', student, answer(5));
  await assert.rejects(call('saveIntroVibeAnswer', student, { ...answer(0, 0), optionId: catalogue.questions[0].options[1].id }), (e) => e.code === 'ABORTED');
  await call('completeIntroVibe', student, { collegeId: 'north', version: catalogue.version });
  const saved = (await db.doc(`colleges/north/studentOnboarding/${student.uid}`).get()).data();
  assert.equal(saved.introComplete, true); assert.equal(saved.revision, 6);
  assert.deepEqual(saved.summary, summaryFor(saved.answers)); assert.deepEqual(saved.summary.completedCategoryIds, []);
  assert.equal(saved.summary.answeredCount, 6);
  await call('saveStudentProfile', student, { ...profile(), bio: 'Updated synthetic bio', avatar: 4 });
  const edited = (await db.doc(`colleges/north/studentOnboarding/${student.uid}`).get()).data();
  assert.equal(edited.introComplete, true); assert.deepEqual(edited.answers, saved.answers); assert.deepEqual(edited.summary, saved.summary);
  assert.equal(edited.profile.bio, 'Updated synthetic bio'); assert.equal(edited.profile.avatar, 4);
  const alternate = saved.answers.map((a, i) => ({ ...a, optionId: catalogue.questions[i].options[2].id }));
  assert.deepEqual(summaryFor(alternate).tags.slice(0, 1), [{ tag: 'Thoughtful', count: 1 }]);
  await db.doc(`colleges/north/members/${student.uid}`).update({ status: 'rejected' });
  await assert.rejects(call('completeIntroVibe', student, { collegeId: 'north', version: catalogue.version }), (e) => e.code === 'PERMISSION_DENIED');
});
