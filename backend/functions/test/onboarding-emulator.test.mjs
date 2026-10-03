import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { createRequire } from 'node:module';

const PROJECT_ID = 'demo-vibecheck-local';
const AUTH_HOST = '127.0.0.1:9099';
const FIRESTORE_HOST = '127.0.0.1:8080';
const FUNCTIONS_HOST = 'http://127.0.0.1:5001';
const require = createRequire(import.meta.url);
const adminApp = require('firebase-admin/app');
const adminAuth = require('firebase-admin/auth');
const adminFirestore = require('firebase-admin/firestore');

assert.equal(process.env.GCLOUD_PROJECT || process.env.FIREBASE_CONFIG?.match(/demo-vibecheck-local/)?.[0], PROJECT_ID,
  'onboarding emulator tests must run only against demo-vibecheck-local');
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, AUTH_HOST);
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, FIRESTORE_HOST);

const app = adminApp.initializeApp({ projectId: PROJECT_ID }, 'onboarding-emulator-tests');
const auth = adminAuth.getAuth(app);
const db = adminFirestore.getFirestore(app);
let unique = 0;

before(async () => {
  assert.ok(await fetch('http://127.0.0.1:9099/emulator/v1/projects/demo-vibecheck-local/config').then((response) => response.ok), 'Auth emulator should be reachable');
});

beforeEach(async () => {
  await db.recursiveDelete(db.collection('collegeDirectory'));
  await db.recursiveDelete(db.collection('collegeEmailVerifications'));
  await db.recursiveDelete(db.collection('colleges'));
  unique += 1;
});

after(async () => {
  await adminApp.deleteApp(app);
});

async function seedDirectory({ firstCreatorUid } = {}) {
  await Promise.all([
    db.doc('collegeDirectory/north').set({
      name: 'North Synthetic College', label: 'North', city: 'Test City', emailDomain: 'north.example.edu', active: true,
      ...(firstCreatorUid ? { firstCreatorUid } : {}),
    }),
    db.doc('collegeDirectory/south').set({
      name: 'South Synthetic College', label: 'South', city: 'Test City', emailDomain: 'south.example.edu', active: true,
    }),
  ]);
}

async function createUser(role = 'student', collegeId = 'north') {
  const email = `${role}-${unique}-${Math.random().toString(36).slice(2)}@example.net`;
  const response = await fetch(`http://${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=demo-key`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: 'synthetic-test-password', returnSecureToken: true }),
  });
  const created = await response.json();
  assert.ok(response.ok, `Auth emulator signup failed: ${JSON.stringify(created)}`);
  await auth.updateUser(created.localId, { emailVerified: true });
  const user = { uid: created.localId, email };
  if (role === 'bootstrap') await auth.setCustomUserClaims(user.uid, { vibecheckBootstrap: true });
  if (role === 'vp') {
    await db.doc(`colleges/${collegeId}`).set({ collegeId, creatorUid: user.uid, vpRoster: [user.uid] });
    await db.doc(`colleges/${collegeId}/members/${user.uid}`).set({ collegeId, uid: user.uid, status: 'approved', role: 'vp', isCreator: true });
  }
  const signedIn = await fetch(`http://${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password: 'synthetic-test-password', returnSecureToken: true }),
  });
  const token = await signedIn.json();
  assert.ok(signedIn.ok, `Auth emulator signin failed: ${JSON.stringify(token)}`);
  return { ...user, idToken: token.idToken };
}

async function call(name, idToken, data = {}) {
  const response = await fetch(`${FUNCTIONS_HOST}/${PROJECT_ID}/us-central1/${name}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(idToken ? { authorization: `Bearer ${idToken}` } : {}),
    },
    body: JSON.stringify({ data }),
  });
  const body = await response.json();
  if (!response.ok || body.error) {
    const error = new Error(body.error?.message || `Callable returned HTTP ${response.status}`);
    error.code = String(body.error?.status || 'UNKNOWN').toLowerCase().replaceAll('_', '-');
    throw error;
  }
  return body.result;
}

async function seedVerifiedCollegeEmail(user, collegeId = 'north') {
  const domain = collegeId === 'north' ? 'north.example.edu' : 'south.example.edu';
  await db.doc(`collegeEmailVerifications/${user.uid}`).set({
    uid: user.uid,
    collegeId,
    email: `${user.uid}@${domain}`,
    status: 'verified',
    expiresAt: adminFirestore.Timestamp.fromDate(new Date(Date.now() + 60 * 60 * 1000)),
  });
}

const validApplication = (collegeId = 'north') => ({
  collegeId,
  originalName: 'Synthetic Student',
  phone: '+15550001111',
  studentNumber: `SYN-${unique}`,
  course: 'Computer Science',
});

test('unauthenticated callable access is denied and the trusted directory returns only approved fields', async () => {
  await seedDirectory();
  await assert.rejects(call('listCollegeDirectory', null), (error) => error.code === 'unauthenticated');
  const user = await createUser();
  const directory = await call('listCollegeDirectory', user.idToken);
  assert.equal(directory.colleges.length, 2);
  assert.deepEqual(Object.keys(directory.colleges[0]).sort(), ['city', 'emailDomain', 'id', 'label', 'name']);
  assert.equal(Object.hasOwn(directory.colleges[0], 'firstCreatorUid'), false);
});

test('application validation requires an active trusted college and a server-verified college email', async () => {
  await seedDirectory();
  const student = await createUser();
  await assert.rejects(call('submitEnrollment', student.idToken, { ...validApplication(), phone: '123' }), (error) => error.code === 'invalid-argument');
  await assert.rejects(call('submitEnrollment', student.idToken, { ...validApplication(), collegeId: 'missing' }), (error) => error.code === 'not-found');
  await assert.rejects(call('submitEnrollment', student.idToken, validApplication()), (error) => error.code === 'failed-precondition');
  assert.equal((await db.doc(`colleges/north/members/${student.uid}`).get()).exists, false);
});

test('submission is persistent and duplicate submit is idempotent', async () => {
  await seedDirectory();
  const student = await createUser();
  await seedVerifiedCollegeEmail(student);
  const first = await call('submitEnrollment', student.idToken, validApplication());
  const second = await call('submitEnrollment', student.idToken, validApplication());
  assert.equal(first.status, 'pending');
  assert.equal(first.duplicate, false);
  assert.equal(second.duplicate, true);
  const application = await db.doc(`colleges/north/enrollments/${student.uid}`).get();
  assert.equal(application.get('originalName'), 'Synthetic Student');
  assert.equal((await db.doc(`colleges/north/members/${student.uid}`).get()).get('status'), 'pending');
});

test('non-VPs, self-review, and a VP from another college cannot review', async () => {
  await seedDirectory();
  const student = await createUser();
  const stranger = await createUser();
  const southVp = await createUser('vp', 'south');
  const northVp = await createUser('vp', 'north');
  await seedVerifiedCollegeEmail(student);
  await call('submitEnrollment', student.idToken, validApplication());
  const request = { collegeId: 'north', applicantUid: student.uid, decision: 'approve' };
  await assert.rejects(call('reviewEnrollment', student.idToken, request), (error) => error.code === 'permission-denied');
  await assert.rejects(call('reviewEnrollment', stranger.idToken, request), (error) => error.code === 'permission-denied');
  await assert.rejects(call('reviewEnrollment', southVp.idToken, request), (error) => error.code === 'permission-denied');
  await assert.rejects(call('listPendingEnrollments', student.idToken, { collegeId: 'north' }), (error) => error.code === 'permission-denied');
  await assert.rejects(call('listPendingEnrollments', southVp.idToken, { collegeId: 'north' }), (error) => error.code === 'permission-denied');
  const queue = await call('listPendingEnrollments', northVp.idToken, { collegeId: 'north' });
  assert.equal(queue.applications.length, 1);
  assert.equal(queue.applications[0].uid, student.uid);
  assert.equal(Object.hasOwn(queue.applications[0], 'phone'), false);
  assert.equal((await db.doc(`colleges/north/members/${student.uid}`).get()).get('status'), 'pending');
});

test('only a designated bootstrap claim can create the first permanent creator VP, and bootstrap is one-time', async () => {
  const creator = await createUser('bootstrap');
  await seedDirectory({ firstCreatorUid: creator.uid });
  const membership = await call('bootstrapCollegeCreator', creator.idToken, { collegeId: 'north' });
  assert.equal(membership.role, 'vp');
  assert.equal(membership.status, 'approved');
  const member = await db.doc(`colleges/north/members/${creator.uid}`).get();
  assert.equal(member.get('isCreator'), true);
  assert.deepEqual(member.get('permissions'), ['reviewEnrollment', 'manageVPs']);
  await assert.rejects(call('bootstrapCollegeCreator', creator.idToken, { collegeId: 'north' }), (error) => error.code === 'already-exists');
  const other = await createUser();
  await assert.rejects(call('bootstrapCollegeCreator', other.idToken, { collegeId: 'south' }), (error) => error.code === 'permission-denied');
});

test('VP rejection persists, owner resubmission restores pending, and approval atomically issues membership', async () => {
  await seedDirectory();
  const vp = await createUser('vp', 'north');
  const student = await createUser();
  await seedVerifiedCollegeEmail(student);
  await call('submitEnrollment', student.idToken, validApplication());
  const rejected = await call('reviewEnrollment', vp.idToken, {
    collegeId: 'north', applicantUid: student.uid, decision: 'reject', reason: 'Please correct the student number.',
  });
  assert.equal(rejected.status, 'rejected');
  assert.equal((await db.doc(`colleges/north/members/${student.uid}`).get()).get('status'), 'rejected');
  const resubmitted = await call('resubmitEnrollment', student.idToken, { ...validApplication(), studentNumber: 'SYN-CORRECTED' });
  assert.equal(resubmitted.status, 'pending');
  const approved = await call('reviewEnrollment', vp.idToken, {
    collegeId: 'north', applicantUid: student.uid, decision: 'approve',
  });
  assert.equal(approved.status, 'approved');
  const [application, membership] = await Promise.all([
    db.doc(`colleges/north/enrollments/${student.uid}`).get(),
    db.doc(`colleges/north/members/${student.uid}`).get(),
  ]);
  assert.equal(application.get('status'), 'approved');
  assert.equal(application.get('studentNumber'), 'SYN-CORRECTED');
  assert.equal(membership.get('status'), 'approved');
  assert.equal(membership.get('role'), 'student');
  const replay = await call('reviewEnrollment', vp.idToken, {
    collegeId: 'north', applicantUid: student.uid, decision: 'approve',
  });
  assert.equal(replay.duplicate, true);
});

test('concurrent approvals issue one approved membership and converge idempotently', async () => {
  await seedDirectory();
  const vp = await createUser('vp', 'north');
  const student = await createUser();
  await seedVerifiedCollegeEmail(student);
  await call('submitEnrollment', student.idToken, validApplication());
  const decision = { collegeId: 'north', applicantUid: student.uid, decision: 'approve' };
  const results = await Promise.all([
    call('reviewEnrollment', vp.idToken, decision),
    call('reviewEnrollment', vp.idToken, decision),
  ]);
  assert.deepEqual(results.map((result) => result.status), ['approved', 'approved']);
  const membership = await db.doc(`colleges/north/members/${student.uid}`).get();
  assert.equal(membership.get('status'), 'approved');
  assert.equal(membership.get('role'), 'student');
});
