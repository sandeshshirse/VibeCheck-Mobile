import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import test, { after } from 'node:test';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { catalogueVersion } from '../src/catalogue-validator.cjs';

const project = process.env.GCLOUD_PROJECT;
assert.equal(project, 'demo-vibecheck-local', 'blocking tests are emulator-only');
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080');
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099');
const runId = randomBytes(6).toString('hex');
const collegeId = `block-test-${runId}`;
const otherCollege = `block-other-${runId}`;
const password = 'BlockEmulator-2026!';
const app = initializeApp({ projectId: project }, `blocking-test-${runId}`);
const auth = getAuth(app);
const db = getFirestore(app);
const users = [];
const paths = new Set();
const functions = `http://127.0.0.1:5001/${project}/us-central1`;
const authApi = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const usernameBits = runId.replace(/[0-9]/g, (x) => String.fromCharCode(97 + Number(x)));
const pairId = (a, b) => createHash('sha256').update(`${collegeId}\0${[a, b].sort()[0]}\0${[a, b].sort()[1]}`).digest('hex');
const pairPath = (a, b) => `colleges/${collegeId}/connections/${pairId(a, b)}`;
const blockPath = (a, b) => `colleges/${collegeId}/studentBlocks/${a}/targets/${b}`;

async function student(label, { role = 'student', status = 'approved', complete = true, college = collegeId } = {}) {
  const email = `${label}-${runId}@demo.vibecheck.test`;
  const user = await auth.createUser({ email, password });
  users.push(user.uid);
  const pathsForUser = [
    `colleges/${college}/members/${user.uid}`,
    `colleges/${college}/studentOnboarding/${user.uid}`,
    `colleges/${college}/publicProfiles/${user.uid}`,
  ];
  pathsForUser.forEach((p) => paths.add(p));
  const username = `block${usernameBits.slice(0, 10)}${label.replace(/[^a-z]/g, '').slice(0, 5)}`.slice(0, 20);
  await Promise.all([
    db.doc(pathsForUser[0]).set({ uid: user.uid, collegeId: college, role, status }),
    db.doc(pathsForUser[1]).set({ profileComplete: complete, introComplete: complete, answers: ['PRIVATE_FIXTURE'] }),
    db.doc(pathsForUser[2]).set({ username, displayName: `Block ${label}`, bio: 'Synthetic blocking fixture.', avatar: 'preset-2', phone: 'PRIVATE_FIXTURE', email: 'PRIVATE_FIXTURE', answers: ['PRIVATE_FIXTURE'] }),
  ]);
  const response = await fetch(`${authApi}/accounts:signInWithPassword?key=demo-local-api-key`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const body = await response.json();
  assert.ok(response.ok && body.idToken, `synthetic ${label} account can authenticate`);
  return { uid: user.uid, email, token: body.idToken, college };
}

async function invoke(name, actor, data) {
  const response = await fetch(`${functions}/${name}`, {
    method: 'POST', headers: { 'content-type': 'application/json', ...(actor ? { authorization: `Bearer ${actor.token}` } : {}) },
    body: JSON.stringify({ data }), signal: AbortSignal.timeout(30000),
  });
  return { status: response.status, body: await response.json() };
}
async function call(name, actor, data) {
  const result = await invoke(name, actor, data);
  if (result.body.error) { const e = new Error(result.body.error.message); e.code = result.body.error.status; throw e; }
  assert.ok(result.status >= 200 && result.status < 300, `${name} succeeds`);
  return result.body.result;
}
async function deny(name, actor, data, code) {
  const result = await invoke(name, actor, data);
  assert.equal(result.body.error?.status, code, `${name} denied with ${code}`);
}
async function accept(a, b) {
  paths.add(pairPath(a.uid, b.uid));
  await call('sendConnectionRequest', a, { collegeId, targetUid: b.uid });
  await call('respondConnectionRequest', b, { collegeId, senderUid: a.uid, decision: 'accept' });
}

after(async () => {
  for (const userUid of users) {
    paths.add(`colleges/${collegeId}/studentBlocks/${userUid}`);
    paths.add(`colleges/${collegeId}/sharedDNA/${userUid}`);
    paths.add(`colleges/${collegeId}/privateDNA/${userUid}`);
    paths.add(`colleges/${collegeId}/dnaHighlights/${userUid}`);
  }
  await Promise.all([...paths].map((path) => path.includes('/sharedDNA/') || path.includes('/studentBlocks/')
    ? db.recursiveDelete(db.doc(path)).catch(() => undefined)
    : db.doc(path).delete().catch(() => undefined)));
  await Promise.all(users.map((uid) => auth.deleteUser(uid).catch(() => undefined)));
  await deleteApp(app);
});

test('private block lifecycle closes pair access, removes relationships and requires fresh connection/consent', async () => {
  console.log('blocking emulator: creating isolated eligibility fixtures');
  const alice = await student('alice');
  const bob = await student('bob');
  const stranger = await student('stranger');
  const vp = await student('vp', { role: 'vp' });
  const pending = await student('pending', { status: 'pending' });
  const rejected = await student('rejected', { status: 'rejected' });
  const incomplete = await student('incomplete', { complete: false });
  const cross = await student('cross', { college: otherCollege });

  await deny('blockStudent', null, { collegeId, targetUid: bob.uid }, 'UNAUTHENTICATED');
  await deny('blockStudent', alice, { collegeId, targetUid: alice.uid }, 'INVALID_ARGUMENT');
  await deny('blockStudent', alice, { collegeId, targetUid: '../bad' }, 'INVALID_ARGUMENT');
  for (const ineligible of [vp, pending, rejected, incomplete, cross])
    await deny('blockStudent', alice, { collegeId, targetUid: ineligible.uid }, 'PERMISSION_DENIED');
  for (const actor of [vp, pending, rejected, incomplete])
    await deny('listBlockedStudents', actor, { collegeId }, 'PERMISSION_DENIED');

  await accept(alice, bob);
  console.log('blocking emulator: seeding one accepted pair and separate audience projections');
  const privateDNA = `colleges/${collegeId}/privateDNA/${alice.uid}`;
  const projection = `colleges/${collegeId}/sharedDNA/${alice.uid}/answers/style.q08`;
  paths.add(privateDNA); paths.add(`colleges/${collegeId}/sharedDNA/${alice.uid}`);
  await db.doc(privateDNA).set({
    ownerUid: alice.uid, collegeId, version: catalogueVersion, revision: 0,
    responses: {
      'style.q08': { version: catalogueVersion, questionId: 'style.q08', state: 'answered', optionIds: [], text: 'Synthetic connections-shared text', otherText: '', specialChoice: null, visibility: 'private', revision: 1 },
      'style.q09': { version: catalogueVersion, questionId: 'style.q09', state: 'answered', optionIds: [], text: 'Synthetic college-shared text', otherText: '', specialChoice: null, visibility: 'private', revision: 1 },
    },
    highlights: [], receipts: [],
  });
  let revision = 0;
  const share = async (questionId, audience, operationId) => {
    const result = await call('shareDNAAnswer', alice, {
      collegeId, version: catalogueVersion, expectedRevision: revision, questionId, audience, operationId,
    });
    revision = result.revision;
    return result;
  };
  await share('style.q08', 'connections', 'block-share-before-test-01');
  await share('style.q09', 'college', 'block-share-college-0001');
  assert.equal((await call('readSharedDNA', bob, { collegeId, ownerUid: alice.uid, audience: 'college' })).answers.length, 1);
  assert.equal((await call('readSharedDNA', bob, { collegeId, ownerUid: alice.uid, audience: 'connections' })).answers.length, 1);

  console.log('blocking emulator: asserting atomic block and both audience denials');
  const block = await call('blockStudent', alice, { collegeId, targetUid: bob.uid });
  assert.deepEqual(block, { blocked: true, duplicate: false, removedRelationship: true });
  assert.equal((await db.doc(pairPath(alice.uid, bob.uid)).get()).exists, false, 'blocking atomically removes accepted pair');
  assert.deepEqual(await call('blockStudent', alice, { collegeId, targetUid: bob.uid }), { blocked: true, duplicate: true, removedRelationship: false });
  paths.add(blockPath(alice.uid, bob.uid));
  const ownerList = await call('listBlockedStudents', alice, { collegeId });
  assert.deepEqual(ownerList.blocked.map((x) => x.uid), [bob.uid]);
  assert.deepEqual((await call('listBlockedStudents', bob, { collegeId })).blocked, [], 'blocked student cannot see another account block record');
  assert.equal(JSON.stringify(ownerList).includes('PRIVATE_FIXTURE'), false, 'list projects only public-card fields');
  await deny('listBlockedStudents', stranger, { collegeId, unexpected: true }, 'INVALID_ARGUMENT');
  await deny('sendConnectionRequest', bob, { collegeId, targetUid: alice.uid }, 'NOT_FOUND');
  await deny('getDiscoverStudent', bob, { collegeId, studentUid: alice.uid }, 'NOT_FOUND');
  const discover = await call('listDiscoverStudents', bob, { collegeId });
  assert.equal(discover.students.some((x) => x.uid === alice.uid), false);
  for (const audience of ['college', 'connections'])
    await deny('readSharedDNA', bob, { collegeId, ownerUid: alice.uid, audience }, 'NOT_FOUND');

  // Either direction blocks, and an ineligible target cannot trap the blocker.
  assert.deepEqual(await call('blockStudent', bob, { collegeId, targetUid: alice.uid }), { blocked: true, duplicate: false, removedRelationship: false }, 'a user can independently block someone who already blocked them');
  assert.deepEqual((await call('listBlockedStudents', bob, { collegeId })).blocked.map((x) => x.uid), [alice.uid]);
  assert.deepEqual((await call('listBlockedStudents', alice, { collegeId })).blocked.map((x) => x.uid), [bob.uid]);
  assert.deepEqual(await call('unblockStudent', bob, { collegeId, targetUid: alice.uid }), { unblocked: true, duplicate: false });
  assert.deepEqual((await call('listBlockedStudents', bob, { collegeId })).blocked, []);
  assert.deepEqual((await call('listBlockedStudents', alice, { collegeId })).blocked.map((x) => x.uid), [bob.uid], 'removing the reverse block does not remove the original owner record');
  await db.doc(`colleges/${collegeId}/members/${bob.uid}`).update({ status: 'rejected' });
  assert.deepEqual(await call('unblockStudent', alice, { collegeId, targetUid: bob.uid }), { unblocked: true, duplicate: false });
  assert.deepEqual(await call('unblockStudent', alice, { collegeId, targetUid: bob.uid }), { unblocked: true, duplicate: true });
  assert.equal((await call('listBlockedStudents', alice, { collegeId })).blocked.length, 0);
  await deny('readSharedDNA', bob, { collegeId, ownerUid: alice.uid, audience: 'connections' }, 'PERMISSION_DENIED');
  await db.doc(`colleges/${collegeId}/members/${bob.uid}`).update({ status: 'approved' });
  console.log('blocking emulator: unblocking ineligible target and checking no old consent restoration');
  await accept(bob, alice);
  assert.deepEqual((await call('readSharedDNA', bob, { collegeId, ownerUid: alice.uid, audience: 'connections' })).answers, [], 'a new acceptedAt does not restore old connection consent');
  assert.equal((await call('readSharedDNA', bob, { collegeId, ownerUid: alice.uid, audience: 'college' })).answers.length, 1, 'the explicitly selected college audience remains governed by its own consent');
  assert.deepEqual(await call('blockStudent', bob, { collegeId, targetUid: alice.uid }), { blocked: true, duplicate: false, removedRelationship: true }, 'the reverse block direction is independent and removes the new pair');
  await deny('sendConnectionRequest', alice, { collegeId, targetUid: bob.uid }, 'NOT_FOUND');
  assert.equal((await call('listDiscoverStudents', alice, { collegeId })).students.some((x) => x.uid === bob.uid), false, 'either block direction hides the pair');
  assert.deepEqual(await call('unblockStudent', bob, { collegeId, targetUid: alice.uid }), { unblocked: true, duplicate: false });

  // Candidate cursors advance even when an entire scanned page is blocked.
  const pageCollege = `block-page-${runId}`;
  paths.add(`colleges/${pageCollege}/members/${alice.uid}`);
  paths.add(`colleges/${pageCollege}/studentOnboarding/${alice.uid}`);
  await db.doc(`colleges/${pageCollege}/members/${alice.uid}`).set({ status: 'approved', role: 'student', collegeId: pageCollege });
  await db.doc(`colleges/${pageCollege}/studentOnboarding/${alice.uid}`).set({ profileComplete: true, introComplete: true });
  const eligibleUids = [];
  for (let i = 0; i < 23; i += 1) {
    const targetUid = `${i < 20 ? 'a' : 'z'}-block-page-${String(i).padStart(3, '0')}-${runId}`;
    eligibleUids.push(targetUid);
    for (const [kind, data] of [
      ['members', { status: 'approved', role: 'student', collegeId: pageCollege }],
      ['studentOnboarding', { profileComplete: true, introComplete: true }],
      ['publicProfiles', { username: `page${i}${usernameBits.slice(0, 8)}`, displayName: `Page Student ${i}`, bio: '', avatar: 'preset-1' }],
    ]) {
      const path = `colleges/${pageCollege}/${kind}/${targetUid}`; paths.add(path); await db.doc(path).set(data);
    }
    if (i < 20) {
      const path = `colleges/${pageCollege}/studentBlocks/${alice.uid}/targets/${targetUid}`;
      paths.add(path); await db.doc(path).set({ blockerUid: alice.uid, blockedUid: targetUid, collegeId: pageCollege });
    }
  }
  const pageOne = await call('listDiscoverStudents', alice, { collegeId: pageCollege });
  assert.deepEqual(pageOne.students, [], 'first candidate page may be empty after block filtering');
  assert.ok(pageOne.nextCursor, 'empty filtered page retains a next cursor');
  const pageTwo = await call('listDiscoverStudents', alice, { collegeId: pageCollege, cursor: pageOne.nextCursor });
  assert.deepEqual(pageTwo.students.map((x) => x.uid), eligibleUids.slice(20));
  assert.equal(pageTwo.nextCursor, null);

  // Block races with send/share serialize through block refs and the canonical pair.
  const raceA = alice;
  const raceB = bob;
  paths.add(pairPath(raceA.uid, raceB.uid)); paths.add(blockPath(raceA.uid, raceB.uid));
  const race = await Promise.allSettled([
    call('sendConnectionRequest', raceA, { collegeId, targetUid: raceB.uid }),
    call('blockStudent', raceA, { collegeId, targetUid: raceB.uid }),
  ]);
  console.log('blocking emulator: request/block race serialized');
  assert.ok(race.some((x) => x.status === 'fulfilled'), 'block/request race made progress');
  assert.equal((await db.doc(pairPath(raceA.uid, raceB.uid)).get()).exists, false, 'no connection survives a committed block');
  await deny('sendConnectionRequest', raceB, { collegeId, targetUid: raceA.uid }, 'NOT_FOUND');

  const acceptA = bob;
  const acceptB = stranger;
  paths.add(pairPath(acceptA.uid, acceptB.uid)); paths.add(blockPath(acceptA.uid, acceptB.uid));
  await call('sendConnectionRequest', acceptA, { collegeId, targetUid: acceptB.uid });
  const acceptRace = await Promise.allSettled([
    call('respondConnectionRequest', acceptB, { collegeId, senderUid: acceptA.uid, decision: 'accept' }),
    call('blockStudent', acceptA, { collegeId, targetUid: acceptB.uid }),
  ]);
  assert.equal(acceptRace[1].status, 'fulfilled', 'block operation commits during concurrent acceptance');
  assert.equal((await db.doc(pairPath(acceptA.uid, acceptB.uid)).get()).exists, false, 'concurrent acceptance cannot leave a connection after block commits');

  const shareA = alice;
  const shareB = stranger;
  paths.add(pairPath(shareA.uid, shareB.uid)); paths.add(blockPath(shareA.uid, shareB.uid));
  paths.add(`colleges/${collegeId}/sharedDNA/${shareA.uid}`);
  await accept(shareA, shareB);
  const raceShares = await Promise.allSettled([
    call('shareDNAAnswer', shareA, { collegeId, version: catalogueVersion, expectedRevision: revision, questionId: 'style.q08', audience: 'connections', operationId: 'block-share-race-0001' }),
    call('blockStudent', shareA, { collegeId, targetUid: shareB.uid }),
  ]);
  assert.ok(raceShares.some((x) => x.status === 'fulfilled'), 'share/block race made progress');
  assert.equal((await db.doc(pairPath(shareA.uid, shareB.uid)).get()).exists, false);
  await deny('readSharedDNA', shareB, { collegeId, ownerUid: shareA.uid, audience: 'connections' }, 'NOT_FOUND');
});
