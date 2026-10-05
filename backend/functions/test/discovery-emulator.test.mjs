import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const project = process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT;
assert.equal(project, 'demo-vibecheck-local', 'discovery tests are emulator-only');
assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'Firestore emulator is required');
assert.ok(process.env.FIREBASE_AUTH_EMULATOR_HOST, 'Auth emulator is required');

const app = initializeApp({ projectId: project }, 'discovery-emulator-tests');
const db = getFirestore(app);
const college = `discovery-test-${Date.now()}`;
const authBase = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const fnBase = `http://127.0.0.1:5001/${project}/us-central1`;
const password = 'DiscoveryLocal-2026!';
const users = [];

async function createUser(label) {
  const response = await fetch(`${authBase}/accounts:signUp?key=demo-local-api-key`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: `${label}-${Date.now()}@example.test`, password, returnSecureToken: true }),
  });
  const data = await response.json();
  assert.ok(response.ok && data.idToken, JSON.stringify(data));
  users.push(data.localId);
  return data;
}

async function call(name, token, data) {
  const response = await fetch(`${fnBase}/${name}`, {
    method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify({ data }),
  });
  return { http: response.status, body: await response.json() };
}

function member(uid, status = 'approved', role = 'student') {
  return { collegeId: college, uid, status, role };
}
function setup(uid, complete = true) {
  return { profileComplete: complete, introComplete: complete };
}
function profile(uid, valid = true) {
  return valid
    ? { username: `user-${uid.slice(-8)}`, displayName: 'Synthetic Student', bio: 'Local only', avatar: 'preset-0', phone: 'PRIVATE', email: 'PRIVATE', answers: ['PRIVATE'] }
    : { username: 42, displayName: 'Malformed', bio: 'Local', avatar: 'bad' };
}

async function put(path, data) { await db.doc(path).set(data); }
async function cleanup() {
  const refs = [db.doc(`collegeDirectory/${college}`)];
  const collections = ['members', 'studentOnboarding', 'publicProfiles'];
  for (const collection of collections) {
    const snap = await db.collection(`colleges/${college}/${collection}`).get();
    snap.docs.forEach((doc) => refs.push(doc.ref));
  }
  await Promise.all(refs.map((ref) => ref.delete()));
  await Promise.all(users.map((uid) => fetch(`http://127.0.0.1:9099/emulator/v1/projects/${project}/accounts/${uid}`, { method: 'DELETE' })));
  await deleteApp(app);
}
after(cleanup);

test('Discover callable enforces eligibility, isolation, pagination and public allowlist', async () => {
  const viewer = await createUser('viewer');
  const vp = await createUser('vp');
  const pending = await createUser('pending');
  const rejected = await createUser('rejected');
  const incomplete = await createUser('incomplete');
  const revoked = await createUser('revoked');
  const malformed = await createUser('malformed');
  const missingProfile = await createUser('missing');
  const otherCollege = await createUser('other');
  await put(`collegeDirectory/${college}`, { collegeId: college, active: true });
  await put(`colleges/${college}/members/${viewer.localId}`, member(viewer.localId));
  await put(`colleges/${college}/studentOnboarding/${viewer.localId}`, setup(viewer.localId));
  await put(`colleges/${college}/members/${vp.localId}`, member(vp.localId, 'approved', 'vp'));
  await put(`colleges/${college}/studentOnboarding/${vp.localId}`, setup(vp.localId));
  for (const [uid, status, complete] of [[pending.localId, 'pending', true], [rejected.localId, 'rejected', true], [incomplete.localId, 'approved', false], [revoked.localId, 'approved', true]]) {
    await put(`colleges/${college}/members/${uid}`, member(uid, status));
    await put(`colleges/${college}/studentOnboarding/${uid}`, setup(uid, complete));
    await put(`colleges/${college}/publicProfiles/${uid}`, profile(uid));
  }
  await put(`colleges/${college}/members/${malformed.localId}`, member(malformed.localId));
  await put(`colleges/${college}/studentOnboarding/${malformed.localId}`, setup(malformed.localId));
  await put(`colleges/${college}/publicProfiles/${malformed.localId}`, profile(malformed.localId, false));
  await put(`colleges/${college}/members/${missingProfile.localId}`, member(missingProfile.localId));
  await put(`colleges/${college}/studentOnboarding/${missingProfile.localId}`, setup(missingProfile.localId));
  await put(`colleges/other-campus/members/${otherCollege.localId}`, { collegeId: 'other-campus', uid: otherCollege.localId, status: 'approved', role: 'student' });
  await put(`colleges/other-campus/studentOnboarding/${otherCollege.localId}`, setup(otherCollege.localId));
  await put(`colleges/other-campus/publicProfiles/${otherCollege.localId}`, profile(otherCollege.localId));
  const eligible = [];
  for (let i = 0; i < 24; i += 1) {
    const user = await createUser(`eligible-${i}`); eligible.push(user.localId);
    await put(`colleges/${college}/members/${user.localId}`, member(user.localId));
    await put(`colleges/${college}/studentOnboarding/${user.localId}`, setup(user.localId));
    await put(`colleges/${college}/publicProfiles/${user.localId}`, profile(user.localId));
  }
  const anon = await call('listDiscoverStudents', null, { collegeId: college });
  assert.equal(anon.body.error.status, 'UNAUTHENTICATED');
  for (const token of [vp.idToken, pending.idToken, rejected.idToken, incomplete.idToken]) {
    assert.equal((await call('listDiscoverStudents', token, { collegeId: college })).body.error.status, 'PERMISSION_DENIED');
  }
  const first = await call('listDiscoverStudents', viewer.idToken, { collegeId: college });
  assert.ok(first.body.result);
  const seen = [...first.body.result.students];
  const fields = ['avatar', 'bio', 'displayName', 'uid', 'username'];
  for (const student of seen) assert.deepEqual(Object.keys(student).sort(), fields);
  let cursor = first.body.result.nextCursor;
  while (cursor) {
    const page = await call('listDiscoverStudents', viewer.idToken, { collegeId: college, cursor });
    assert.ok(page.body.result); seen.push(...page.body.result.students); cursor = page.body.result.nextCursor;
  }
  assert.equal(new Set(seen.map((s) => s.uid)).size, seen.length);
  assert.ok(eligible.every((uid) => seen.some((s) => s.uid === uid)));
  for (const uid of [viewer.localId, vp.localId, pending.localId, rejected.localId, incomplete.localId, revoked.localId, malformed.localId, missingProfile.localId]) assert.ok(!seen.some((s) => s.uid === uid));
  assert.equal((await call('listDiscoverStudents', viewer.idToken, { collegeId: 'other-campus' })).body.error.status, 'PERMISSION_DENIED');
  assert.equal((await call('getDiscoverStudent', viewer.idToken, { collegeId: college, studentUid: otherCollege.localId })).body.error.status, 'NOT_FOUND');
  assert.equal((await call('listDiscoverStudents', viewer.idToken, { collegeId: college, cursor: 'bad/path' })).body.error.status, 'INVALID_ARGUMENT');
  assert.equal((await call('listDiscoverStudents', viewer.idToken, { collegeId: college, extra: true })).body.error.status, 'INVALID_ARGUMENT');
  await put(`colleges/${college}/members/${eligible[0]}`, { ...member(eligible[0]), status: 'rejected' });
  const detail = await call('getDiscoverStudent', viewer.idToken, { collegeId: college, studentUid: eligible[0] });
  assert.equal(detail.body.error.status, 'NOT_FOUND');
  await put(`colleges/${college}/members/${viewer.localId}`, { ...member(viewer.localId), status: 'rejected' });
  assert.equal((await call('listDiscoverStudents', viewer.idToken, { collegeId: college })).body.error.status, 'PERMISSION_DENIED');
});
