import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import test, { after } from 'node:test';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const project = process.env.GCLOUD_PROJECT;
assert.equal(project, 'demo-vibecheck-local', 'connection tests are emulator-only');
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080');
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099');
const runId = randomBytes(6).toString('hex');
const collegeId = `connection-test-${runId}`;
const otherCollegeId = `connection-other-${runId}`;
const usernameRunId = runId.replace(/[0-9]/g, (digit) => String.fromCharCode(97 + Number(digit)));
const password = 'ConnectionLocal-2026!';
const app = initializeApp({ projectId: project }, `connections-${runId}`);
const auth = getAuth(app);
const db = getFirestore(app);
const authBase = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const functionsBase = `http://127.0.0.1:5001/${project}/us-central1`;
const users = [];
const fixturePaths = new Set();
const pairId = (a, b) => createHash('sha256').update(`${collegeId}\0${[a, b].sort()[0]}\0${[a, b].sort()[1]}`).digest('hex');
const pairPath = (a, b) => `colleges/${collegeId}/connections/${pairId(a, b)}`;

async function createStudent(label, { status = 'approved', role = 'student', complete = true, college = collegeId } = {}) {
  const user = await auth.createUser({ email: `${label}-${runId}@example.test`, password });
  users.push(user.uid);
  const membershipPath = `colleges/${college}/members/${user.uid}`;
  const setupPath = `colleges/${college}/studentOnboarding/${user.uid}`;
  const profilePath = `colleges/${college}/publicProfiles/${user.uid}`;
  fixturePaths.add(membershipPath); fixturePaths.add(setupPath); fixturePaths.add(profilePath);
  await Promise.all([
    db.doc(membershipPath).set({ collegeId: college, uid: user.uid, status, role }),
    db.doc(setupPath).set({ profileComplete: complete, introComplete: complete, answers: ['PRIVATE_FIXTURE'] }),
    db.doc(profilePath).set({
      username: `user${usernameRunId.slice(0, 6)}${label.replace(/[^a-z]/g, '').slice(0, 7)}`.slice(0, 20),
      displayName: `Synthetic ${label}`,
      bio: 'Emulator connection fixture',
      avatar: 'preset-2',
      sharedTraits: [],
      phone: 'PRIVATE_FIXTURE',
      email: 'PRIVATE_FIXTURE',
      answers: ['PRIVATE_FIXTURE'],
    }),
  ]);
  const response = await fetch(`${authBase}/accounts:signInWithPassword?key=demo-local-api-key`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: user.email, password, returnSecureToken: true }),
  });
  const body = await response.json();
  assert.ok(response.ok && body.idToken, 'synthetic account must sign in to Auth emulator');
  return { uid: user.uid, token: body.idToken, college };
}

async function invoke(name, account, data) {
  const response = await fetch(`${functionsBase}/${name}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(account ? { authorization: `Bearer ${account.token}` } : {}) },
    body: JSON.stringify({ data }),
  });
  return { status: response.status, body: await response.json() };
}

async function result(name, account, data) {
  const response = await invoke(name, account, data);
  if (response.body.error) {
    const error = new Error(response.body.error.message);
    error.code = response.body.error.status;
    error.httpStatus = response.status;
    throw error;
  }
  assert.ok(response.status >= 200 && response.status < 300);
  return response.body.result;
}

function trackPair(a, b) { fixturePaths.add(pairPath(a.uid, b.uid)); }

after(async () => {
  for (const path of fixturePaths) await db.doc(path).delete().catch(() => undefined);
  await Promise.all(users.map((uid) => fetch(`http://127.0.0.1:9099/emulator/v1/projects/${project}/accounts/${uid}`, { method: 'DELETE' })));
  await deleteApp(app);
});

test('authorization, safe reads, request decisions, cancellation and removal', async () => {
  const sender = await createStudent('sender');
  const recipient = await createStudent('recipient');
  const unrelated = await createStudent('unrelated');
  const vp = await createStudent('vp', { role: 'vp' });
  const pending = await createStudent('pending', { status: 'pending' });
  const rejected = await createStudent('rejected', { status: 'rejected' });
  const incomplete = await createStudent('incomplete', { complete: false });
  const crossCollege = await createStudent('crosscollege', { college: otherCollegeId });
  const input = { collegeId, targetUid: recipient.uid };
  trackPair(sender, recipient);

  for (const name of ['sendConnectionRequest', 'listConnections', 'respondConnectionRequest', 'cancelConnectionRequest', 'removeConnection']) {
    const anon = await invoke(name, null, { collegeId, targetUid: recipient.uid, senderUid: sender.uid, decision: 'accept', recipientUid: recipient.uid, otherUid: recipient.uid });
    assert.equal(anon.body.error.status, 'UNAUTHENTICATED', `${name} rejects signed-out callers`);
  }
  for (const denied of [vp, pending, rejected, incomplete]) {
    const response = await invoke('sendConnectionRequest', denied, input);
    assert.equal(response.body.error.status, 'PERMISSION_DENIED');
    const list = await invoke('listConnections', denied, { collegeId });
    assert.equal(list.body.error.status, 'PERMISSION_DENIED');
  }
  for (const ineligibleTarget of [vp, pending, rejected, incomplete]) {
    const response = await invoke('sendConnectionRequest', sender, { collegeId, targetUid: ineligibleTarget.uid });
    assert.equal(response.body.error.status, 'PERMISSION_DENIED', 'the target must also be an approved completed student');
  }
  assert.equal((await invoke('sendConnectionRequest', sender, { ...input, targetUid: sender.uid })).body.error.status, 'INVALID_ARGUMENT');
  assert.equal((await invoke('sendConnectionRequest', sender, { ...input, targetUid: crossCollege.uid })).body.error.status, 'PERMISSION_DENIED');
  assert.equal((await invoke('sendConnectionRequest', sender, { ...input, unexpected: true })).body.error.status, 'INVALID_ARGUMENT');

  const first = await result('sendConnectionRequest', sender, input);
  assert.deepEqual(first, { status: 'pending', duplicate: false, reciprocal: false });
  assert.deepEqual(await result('sendConnectionRequest', sender, input), { status: 'pending', duplicate: true, reciprocal: false });
  const senderList = await result('listConnections', sender, { collegeId });
  const recipientList = await result('listConnections', recipient, { collegeId });
  assert.deepEqual(senderList.relationships.map((r) => r.direction), ['outgoing']);
  assert.deepEqual(recipientList.relationships.map((r) => r.direction), ['incoming']);
  assert.deepEqual(Object.keys(recipientList.relationships[0].student).sort(), ['avatar', 'bio', 'displayName', 'uid', 'username']);
  assert.equal(JSON.stringify(recipientList).includes('PRIVATE_FIXTURE'), false, 'relationship reads must not leak contact or answer fixture fields');
  assert.equal((await result('listConnections', unrelated, { collegeId })).relationships.length, 0);

  assert.equal((await invoke('respondConnectionRequest', sender, { collegeId, senderUid: recipient.uid, decision: 'accept' })).body.error.status, 'PERMISSION_DENIED');
  await assert.rejects(result('respondConnectionRequest', recipient, { collegeId, senderUid: sender.uid, decision: 'approve' }), (error) => error.code === 'INVALID_ARGUMENT');
  assert.deepEqual(await result('respondConnectionRequest', recipient, { collegeId, senderUid: sender.uid, decision: 'accept' }), { status: 'accepted', duplicate: false });
  assert.deepEqual(await result('respondConnectionRequest', recipient, { collegeId, senderUid: sender.uid, decision: 'accept' }), { status: 'accepted', duplicate: true });
  assert.equal((await result('listConnections', sender, { collegeId })).relationships[0].direction, 'accepted');
  assert.equal((await invoke('removeConnection', unrelated, { collegeId, otherUid: sender.uid })).body.error.status, 'NOT_FOUND');
  assert.deepEqual(await result('removeConnection', recipient, { collegeId, otherUid: sender.uid }), { status: 'removed', duplicate: false });
  assert.deepEqual(await result('removeConnection', sender, { collegeId, otherUid: recipient.uid }), { status: 'removed', duplicate: true });

  assert.equal((await result('sendConnectionRequest', sender, input)).status, 'pending', 'a removed pair can start a fresh request');
  assert.deepEqual(await result('respondConnectionRequest', recipient, { collegeId, senderUid: sender.uid, decision: 'decline' }), { status: 'declined', duplicate: false });
  assert.deepEqual(await result('respondConnectionRequest', recipient, { collegeId, senderUid: sender.uid, decision: 'decline' }), { status: 'declined', duplicate: true });
  assert.equal((await invoke('respondConnectionRequest', recipient, { collegeId, senderUid: sender.uid, decision: 'accept' })).body.error.status, 'FAILED_PRECONDITION');

  assert.equal((await result('sendConnectionRequest', sender, input)).status, 'pending', 'a declined pair can be requested again');
  assert.equal((await invoke('cancelConnectionRequest', recipient, { collegeId, recipientUid: sender.uid })).body.error.status, 'PERMISSION_DENIED');
  assert.deepEqual(await result('cancelConnectionRequest', sender, { collegeId, recipientUid: recipient.uid }), { status: 'cancelled', duplicate: false });
  assert.deepEqual(await result('cancelConnectionRequest', sender, { collegeId, recipientUid: recipient.uid }), { status: 'cancelled', duplicate: true });
});

test('simultaneous opposite requests converge on one accepted pair and concurrent decisions remain atomic', async () => {
  const alice = await createStudent('concurrenta');
  const bob = await createStudent('concurrentb');
  trackPair(alice, bob);
  const [left, right] = await Promise.all([
    result('sendConnectionRequest', alice, { collegeId, targetUid: bob.uid }),
    result('sendConnectionRequest', bob, { collegeId, targetUid: alice.uid }),
  ]);
  assert.deepEqual([left.status, right.status].sort(), ['accepted', 'pending']);
  const pair = await db.doc(pairPath(alice.uid, bob.uid)).get();
  assert.equal(pair.get('status'), 'accepted');
  assert.deepEqual(pair.get('participantUids'), [alice.uid, bob.uid].sort());

  const carol = await createStudent('concurrentc');
  trackPair(carol, bob);
  await result('sendConnectionRequest', carol, { collegeId, targetUid: bob.uid });
  const decisions = await Promise.allSettled([
    result('respondConnectionRequest', bob, { collegeId, senderUid: carol.uid, decision: 'accept' }),
    result('respondConnectionRequest', bob, { collegeId, senderUid: carol.uid, decision: 'decline' }),
  ]);
  assert.equal(decisions.filter((item) => item.status === 'fulfilled').length, 1);
  assert.equal(decisions.filter((item) => item.status === 'rejected' && item.reason.code === 'FAILED_PRECONDITION').length, 1);
  const decided = await db.doc(pairPath(carol.uid, bob.uid)).get();
  assert.ok(['accepted', 'declined'].includes(decided.get('status')));
});

test('reciprocal intent auto-accepts; membership revocation denies subsequent reads and actions', async () => {
  const first = await createStudent('reciprocal');
  const second = await createStudent('revoked');
  trackPair(first, second);
  await result('sendConnectionRequest', first, { collegeId, targetUid: second.uid });
  assert.deepEqual(await result('sendConnectionRequest', second, { collegeId, targetUid: first.uid }), { status: 'accepted', duplicate: false, reciprocal: true });
  await db.doc(`colleges/${collegeId}/members/${second.uid}`).update({ status: 'rejected' });
  assert.equal((await result('listConnections', first, { collegeId })).relationships.length, 0, 'a revoked target is omitted from an eligible viewer list');
  assert.equal((await invoke('removeConnection', first, { collegeId, otherUid: second.uid })).body.error.status, 'PERMISSION_DENIED');
  assert.equal((await invoke('listConnections', second, { collegeId })).body.error.status, 'PERMISSION_DENIED');
});
