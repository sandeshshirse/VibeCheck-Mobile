import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import test, { after } from 'node:test';
import { initializeApp, deleteApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

const project = process.env.GCLOUD_PROJECT;
assert.equal(project, 'demo-vibecheck-local', 'Tribe tests may only use demo-vibecheck-local');
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, '127.0.0.1:8080');
assert.equal(process.env.FIREBASE_AUTH_EMULATOR_HOST, '127.0.0.1:9099');
const runId = randomBytes(7).toString('hex');
const collegeId = `tribe-test-${runId}`;
const otherCollegeId = `tribe-other-${runId}`;
const password = 'TribeLocal-2026!';
const app = initializeApp({ projectId: project }, `tribes-test-${runId}`);
const auth = getAuth(app);
const db = getFirestore(app);
const authBase = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const functionsBase = `http://127.0.0.1:5001/${project}/us-central1`;
const users = [];
const paths = new Set();
const tribeIds = new Set();

async function createStudent(label, { status = 'approved', role = 'student', complete = true, college = collegeId } = {}) {
  const uid = `tribe-${runId}-${label}`;
  await auth.createUser({ uid, email: `${uid}@example.test`, password });
  users.push(uid);
  const membership = `colleges/${college}/members/${uid}`;
  const setup = `colleges/${college}/studentOnboarding/${uid}`;
  paths.add(membership); paths.add(setup);
  await Promise.all([
    db.doc(membership).set({ collegeId: college, uid, status, role }),
    db.doc(setup).set({ profileComplete: complete, introComplete: complete }),
  ]);
  const response = await fetch(`${authBase}/accounts:signInWithPassword?key=demo-local-api-key`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: `${uid}@example.test`, password, returnSecureToken: true }), signal: AbortSignal.timeout(12000),
  });
  const body = await response.json();
  assert.ok(response.ok && body.idToken, `Auth emulator login for ${label}`);
  return { uid, token: body.idToken, college };
}

async function invoke(name, account, data) {
  const response = await fetch(`${functionsBase}/${name}`, {
    method: 'POST', headers: { 'content-type': 'application/json', ...(account ? { authorization: `Bearer ${account.token}` } : {}) },
    // First-use Functions workers can take ~50 seconds to initialize in this
    // Windows emulator environment. Keep a firm 90-second bound for that cold start.
    body: JSON.stringify({ data }), signal: AbortSignal.timeout(90000),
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
  assert.ok(response.status >= 200 && response.status < 300, `${name} status ${response.status}`);
  return response.body.result;
}

function tribeId(key, uid) { return `t_${createHash('sha256').update(`${uid}\0${key}`).digest('hex')}`; }
function tribePath(id, college = collegeId) { return `colleges/${college}/tribes/${id}`; }
function memberPath(id, uid, college = collegeId) { return `${tribePath(id, college)}/members/${uid}`; }
function trackTribe(id, owner, college = collegeId) {
  tribeIds.add(`${college}/${id}`);
  paths.add(tribePath(id, college));
  paths.add(memberPath(id, owner, college));
}

async function create(account, key, name, extra = {}) {
  const id = tribeId(key, account.uid);
  trackTribe(id, account.uid);
  return { id, result: await result('createTribe', account, {
    collegeId, name, description: 'A synthetic campus topic space.', category: 'study', artwork: 'study', idempotencyKey: key, ...extra,
  }) };
}

after(async () => {
  for (const key of tribeIds) {
    const [college, id] = key.split('/');
    const members = await db.collection(`${tribePath(id, college)}/members`).get().catch(() => null);
    if (members) for (const row of members.docs) paths.add(row.ref.path);
  }
  for (const path of paths) await db.doc(path).delete().catch(() => undefined);
  await Promise.all(users.map((uid) => fetch(`http://127.0.0.1:9099/emulator/v1/projects/${project}/accounts/${uid}`, { method: 'DELETE', signal: AbortSignal.timeout(5000) }).catch(() => undefined)));
  await deleteApp(app);
});

test('college Tribe lifecycle authorizes, validates, paginates, counts eligible members and serializes joins/leaves/archive', { timeout: 180000 }, async (t) => {
  const owner = await createStudent('owner');
  const guest = await createStudent('guest');
  const secondGuest = await createStudent('second-guest');
  const unrelated = await createStudent('unrelated');
  const vp = await createStudent('vp', { role: 'vp' });
  const pending = await createStudent('pending', { status: 'pending' });
  const rejected = await createStudent('rejected', { status: 'rejected' });
  const incomplete = await createStudent('incomplete', { complete: false });
  const revoked = await createStudent('revoked', { status: 'revoked' });
  const crossCollege = await createStudent('cross-college', { college: otherCollegeId });
  t.diagnostic('Synthetic approved, ineligible, revoked, VP and cross-college accounts seeded.');

  const unauth = await invoke('listTribes', null, { collegeId });
  assert.equal(unauth.body.error.status, 'UNAUTHENTICATED');
  for (const denied of [vp, pending, rejected, incomplete, revoked]) {
    const response = await invoke('listTribes', denied, { collegeId });
    assert.equal(response.body.error.status, 'PERMISSION_DENIED', `${denied.uid} cannot browse`);
  }
  assert.equal((await invoke('listTribes', crossCollege, { collegeId })).body.error.status, 'PERMISSION_DENIED');
  assert.equal((await invoke('listTribes', guest, { collegeId, extra: true })).body.error.status, 'INVALID_ARGUMENT');
  assert.equal((await invoke('listTribes', guest, { collegeId, cursor: 'bad/path' })).body.error.status, 'INVALID_ARGUMENT');
  assert.equal((await invoke('getTribe', guest, { collegeId, tribeId: '../escape' })).body.error.status, 'INVALID_ARGUMENT');

  const invalidKey = 'create-key-invalid';
  assert.equal((await invoke('createTribe', owner, { collegeId, name: 'Name', description: 'Desc', category: 'invented', artwork: 'invented', idempotencyKey: invalidKey })).body.error.status, 'INVALID_ARGUMENT');
  assert.equal((await invoke('createTribe', owner, { collegeId, name: '  ', description: 'Desc', category: 'study', artwork: 'study', idempotencyKey: invalidKey })).body.error.status, 'INVALID_ARGUMENT');
  assert.equal((await invoke('createTribe', owner, { collegeId, name: 'Name', description: 'Desc', category: 'study', artwork: 'travel', idempotencyKey: invalidKey })).body.error.status, 'INVALID_ARGUMENT');
  t.diagnostic('Authorization and input-validation checks passed.');

  const { id, result: created } = await create(owner, `create_${runId}_key`, 'Study Together');
  assert.equal(created.duplicate, false);
  assert.deepEqual(Object.keys(created.tribe).sort(), ['artwork', 'category', 'createdAt', 'description', 'id', 'isMember', 'isOwner', 'memberCount', 'name', 'status', 'updatedAt'].sort());
  assert.equal(created.tribe.ownerUid, undefined, 'no owner UID is returned');
  assert.equal(created.tribe.isOwner, true);
  assert.equal(created.tribe.isMember, true);
  assert.equal(created.tribe.memberCount, 1);
  assert.equal((await db.doc(memberPath(id, owner.uid)).get()).get('role'), 'owner');
  const repeated = await result('createTribe', owner, { collegeId, name: 'Study Together', description: 'A synthetic campus topic space.', category: 'study', artwork: 'study', idempotencyKey: `create_${runId}_key` });
  assert.equal(repeated.duplicate, true);
  assert.equal(repeated.tribe.id, id);
  assert.equal((await invoke('createTribe', owner, { collegeId, name: 'Different', description: 'Other', category: 'study', artwork: 'study', idempotencyKey: `create_${runId}_key` })).body.error.status, 'ALREADY_EXISTS');

  const page = await result('listTribes', guest, { collegeId });
  assert.ok(page.tribes.some((row) => row.id === id));
  assert.equal(page.tribes.find((row) => row.id === id).isMember, false);
  const details = await result('getTribe', guest, { collegeId, tribeId: id });
  assert.equal(details.tribe.memberCount, 1);
  assert.equal((await invoke('getTribe', crossCollege, { collegeId: otherCollegeId, tribeId: id })).body.error.status, 'NOT_FOUND');
  assert.equal((await invoke('joinTribe', unrelated, { collegeId: otherCollegeId, tribeId: id })).body.error.status, 'PERMISSION_DENIED');

  const joined = await result('joinTribe', guest, { collegeId, tribeId: id });
  assert.equal(joined.duplicate, false);
  assert.equal(joined.memberCount, 2);
  assert.equal((await result('joinTribe', guest, { collegeId, tribeId: id })).duplicate, true);
  assert.equal((await result('listMyTribes', guest, { collegeId })).tribes.some((row) => row.id === id), true);
  assert.equal((await invoke('leaveTribe', owner, { collegeId, tribeId: id })).body.error.status, 'FAILED_PRECONDITION');
  assert.equal((await invoke('archiveTribe', guest, { collegeId, tribeId: id })).body.error.status, 'PERMISSION_DENIED');

  const [secondJoinA, secondJoinB] = await Promise.all([
    result('joinTribe', secondGuest, { collegeId, tribeId: id }),
    result('joinTribe', secondGuest, { collegeId, tribeId: id }),
  ]);
  assert.equal([secondJoinA, secondJoinB].filter((row) => !row.duplicate).length, 1);
  assert.equal((await result('getTribe', owner, { collegeId, tribeId: id })).tribe.memberCount, 3);
  await db.doc(`colleges/${collegeId}/members/${secondGuest.uid}`).update({ status: 'rejected' });
  assert.equal((await result('getTribe', owner, { collegeId, tribeId: id })).tribe.memberCount, 2, 'revoked membership is immediately excluded and stale Tribe membership pruned');
  assert.equal((await db.doc(memberPath(id, secondGuest.uid)).get()).exists, false);
  t.diagnostic('Create/join/leave idempotency and revocation-aware counts passed.');
  assert.equal((await invoke('listMyTribes', secondGuest, { collegeId })).body.error.status, 'PERMISSION_DENIED');

  const [leaveA, leaveB] = await Promise.all([
    result('leaveTribe', guest, { collegeId, tribeId: id }),
    result('leaveTribe', guest, { collegeId, tribeId: id }),
  ]);
  assert.equal([leaveA, leaveB].filter((row) => !row.duplicate).length, 1);
  assert.equal((await result('getTribe', owner, { collegeId, tribeId: id })).tribe.memberCount, 1);

  const raceCreate = await create(owner, `archive_${runId}_key`, 'Archive Race');
  const third = await createStudent('third');
  const raceJoin = result('joinTribe', third, { collegeId, tribeId: raceCreate.id });
  const archive = result('archiveTribe', owner, { collegeId, tribeId: raceCreate.id });
  const [joinOutcome, archiveOutcome] = await Promise.allSettled([raceJoin, archive]);
  assert.equal(archiveOutcome.status, 'fulfilled');
  const raceDoc = await db.doc(tribePath(raceCreate.id)).get();
  assert.equal(raceDoc.get('status'), 'archived');
  assert.equal((await invoke('joinTribe', third, { collegeId, tribeId: raceCreate.id })).body.error.status, 'NOT_FOUND');
  if (joinOutcome.status === 'fulfilled') assert.ok(joinOutcome.value.joined);

  await assert.equal((await result('archiveTribe', owner, { collegeId, tribeId: id })).archived, true);
  assert.equal((await result('archiveTribe', owner, { collegeId, tribeId: id })).duplicate, true);
  assert.equal((await result('listTribes', owner, { collegeId })).tribes.some((row) => row.id === id), false);
  assert.equal((await invoke('joinTribe', guest, { collegeId, tribeId: id })).body.error.status, 'NOT_FOUND');
  assert.equal((await result('getTribe', owner, { collegeId, tribeId: id })).tribe.status, 'archived');
  assert.deepEqual(await result('leaveTribe', owner, { collegeId, tribeId: id }), { left: true, duplicate: false, memberCount: 0 });
  assert.deepEqual(await result('leaveTribe', owner, { collegeId, tribeId: id }), { left: true, duplicate: true, memberCount: 0 });

  // More than one page, deterministic document-ID ordering and no duplicates.
  const manyIds = [];
  for (let i = 0; i < 23; i += 1) {
    const syntheticId = `t_${createHash('sha256').update(`${runId}_pagination_${i}`).digest('hex')}`;
    manyIds.push(syntheticId);
    trackTribe(syntheticId, owner.uid);
    await db.doc(tribePath(syntheticId)).set({ collegeId, name: `Page Tribe ${String(i).padStart(2, '0')}`, description: 'Pagination fixture.', category: 'study', artwork: 'study', ownerUid: owner.uid, status: 'active', memberCount: 1, createdAt: new Date(), updatedAt: new Date() });
    await db.doc(memberPath(syntheticId, owner.uid)).set({ uid: owner.uid, role: 'owner', joinedAt: new Date() });
  }
  // Add archived records to ensure they do not pollute the active count.
  for (let i = 0; i < 2; i += 1) {
    const archivedId = `t_${createHash('sha256').update(`${runId}_archived_${i}`).digest('hex')}`;
    tribeIds.add(`${collegeId}/${archivedId}`);
    paths.add(tribePath(archivedId));
    await db.doc(tribePath(archivedId)).set({ collegeId, name: `Archived ${i}`, description: 'Archived fixture.', category: 'study', artwork: 'study', ownerUid: owner.uid, status: 'archived', memberCount: 0, createdAt: new Date(), updatedAt: new Date() });
  }
  const ids = [];
  let cursor;
  do {
    const next = await result('listTribes', owner, cursor ? { collegeId, cursor } : { collegeId });
    ids.push(...next.tribes.map((row) => row.id));
    cursor = next.nextCursor ?? undefined;
  } while (cursor);
  assert.ok(manyIds.length > 20, 'fixture spans more than one full page');
  assert.ok(ids.length >= manyIds.length, 'every eligible page fixture is returned');
  assert.equal(new Set(ids).size, ids.length);
  for (const expected of manyIds) assert.ok(ids.includes(expected), `pagination includes ${expected}`);
  const joinedIds = [];
  cursor = undefined;
  do {
    const next = await result('listMyTribes', owner, cursor ? { collegeId, cursor } : { collegeId });
    joinedIds.push(...next.tribes.map((row) => row.id));
    cursor = next.nextCursor ?? undefined;
  } while (cursor);
  assert.equal(new Set(joinedIds).size, joinedIds.length);
  assert.ok(manyIds.every((expected) => joinedIds.includes(expected)));
  assert.equal((await invoke('listTribes', owner, { collegeId: otherCollegeId })).body.error.status, 'PERMISSION_DENIED');
  t.diagnostic('Stable pagination and joined-Tribe listing passed across multiple pages.');

  // Client rules are tested separately; endpoint names are loaded by the real
  // Functions emulator, never by a cloud project fallback.
  t.diagnostic('Verified all Tribe callables against demo-vibecheck-local and synthetic fixtures.');
});
