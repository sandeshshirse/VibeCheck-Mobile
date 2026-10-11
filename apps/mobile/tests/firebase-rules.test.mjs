import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, deleteDoc, doc, getDoc, getDocs, limit, query, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectId = 'demo-vibecheck-local';
const runId = randomBytes(6).toString('hex');
const north = `rules-${runId}-north`;
const south = `rules-${runId}-south`;
const uid = (name) => `rules-${runId}-${name}`;
const profile = {
  username: `student${runId}`,
  displayName: 'Synthetic Student',
  avatar: 'preset-1',
  bio: 'A short public bio',
  sharedTraits: [],
  updatedAt: new Date(),
};

let testEnv;
const createdPaths = new Set();

before(async () => {
  assert.equal(process.env.GCLOUD_PROJECT, projectId, 'rules tests must stay on demo-vibecheck-local');
  assert.ok(process.env.FIRESTORE_EMULATOR_HOST, 'refusing to connect without Firestore emulator');
  testEnv = await initializeTestEnvironment({
    projectId,
    firestore: {
      host: '127.0.0.1',
      port: 8080,
      rules: readFileSync(path.resolve(here, '..', '..', '..', 'backend', 'firebase', 'firestore.rules'), 'utf8'),
    },
  });
});

after(async () => {
  if (!testEnv) return;
  // Remove only documents this run created. Never clear shared emulator data.
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await Promise.all([...createdPaths].map((pathName) => deleteDoc(doc(db, pathName))));
  });
  await testEnv.cleanup();
});

async function seedDoc(pathName, data) {
  createdPaths.add(pathName);
  await testEnv.withSecurityRulesDisabled((context) => setDoc(doc(context.firestore(), pathName), data));
}

async function seedMember(collegeId, name, { status = 'approved', role = 'student' } = {}) {
  const memberUid = uid(name);
  await seedDoc(`colleges/${collegeId}/members/${memberUid}`, { status, role });
  return memberUid;
}

async function seedCompletedStudent(collegeId, memberUid, complete = true) {
  await seedDoc(`colleges/${collegeId}/studentOnboarding/${memberUid}`, {
    profileComplete: true,
    introComplete: complete,
  });
}

async function seedPublicProfile(collegeId, profileUid, data = profile) {
  await seedDoc(`colleges/${collegeId}/publicProfiles/${profileUid}`, data);
}

function user(userUid, token = {}) {
  return testEnv.authenticatedContext(userUid, token).firestore();
}

function publicProfileRef(db, collegeId, profileUid) {
  return doc(db, 'colleges', collegeId, 'publicProfiles', profileUid);
}

test('signed-out clients cannot read profiles, memberships, private data, directory or enrollment', async () => {
  const owner = await seedMember(north, 'signedout-owner');
  await seedPublicProfile(north, owner);
  const db = testEnv.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, 'privateUsers', owner)));
  await assertFails(getDoc(publicProfileRef(db, north, owner)));
  await assertFails(getDoc(doc(db, 'colleges', north, 'members', owner)));
  await assertFails(getDocs(collection(db, 'colleges', north, 'publicProfiles')));
  await assertFails(setDoc(publicProfileRef(db, north, owner), profile));
  await assertFails(getDoc(doc(db, 'collegeDirectory', north)));
  await assertFails(getDoc(doc(db, 'colleges', north, 'enrollments', owner)));
  await assertFails(setDoc(doc(db, 'collegeEmailVerifications', owner), { status: 'verified' }));
});

test('only an approved student can directly get their own profile; peers and all list/query reads use callables', async () => {
  const owner = await seedMember(north, 'owner');
  const peer = await seedMember(north, 'peer');
  const viewer = await seedMember(north, 'viewer');
  await seedPublicProfile(north, owner);
  await seedPublicProfile(north, peer);
  await seedPublicProfile(north, viewer);
  await seedDoc(`colleges/${north}/connections/synthetic-pair`, {
    collegeId: north, participantUids: [owner, peer].sort(), senderUid: owner, recipientUid: peer,
    status: 'pending', createdAt: new Date(), updatedAt: new Date(),
  });

  const ownerDb = user(owner);
  const viewerDb = user(viewer);
  await assertSucceeds(getDoc(publicProfileRef(ownerDb, north, owner)));
  await assertFails(getDoc(publicProfileRef(viewerDb, north, owner)));
  await assertFails(getDoc(publicProfileRef(viewerDb, north, peer)));
  await assertFails(getDocs(collection(viewerDb, 'colleges', north, 'publicProfiles')));
  await assertFails(getDocs(query(collection(viewerDb, 'colleges', north, 'publicProfiles'), limit(1))));
  await assertFails(getDoc(doc(viewerDb, 'colleges', north, 'connections', 'synthetic-pair')));
  await assertFails(getDoc(doc(ownerDb, 'colleges', north, 'connections', 'synthetic-pair')));
  await assertFails(getDocs(collection(viewerDb, 'colleges', north, 'connections')));
  await assertFails(setDoc(doc(viewerDb, 'colleges', north, 'connections', 'forged-pair'), {
    collegeId: north, participantUids: [viewer, peer], senderUid: viewer, recipientUid: peer, status: 'accepted',
  }));
  await assertFails(setDoc(publicProfileRef(ownerDb, north, owner), profile));
  await assertFails(updateDoc(publicProfileRef(ownerDb, north, owner), { bio: 'Changed', updatedAt: serverTimestamp() }));
  await assertFails(setDoc(publicProfileRef(ownerDb, north, uid('forged')), { ...profile, phone: '5550100' }));
  await assertFails(setDoc(publicProfileRef(ownerDb, north, uid('forged-id')), { ...profile, idDocumentPath: 'private/id.jpg' }));
  await assertFails(updateDoc(doc(ownerDb, 'colleges', north, 'members', owner), { role: 'vp' }));
  await assertFails(updateDoc(doc(ownerDb, 'colleges', north, 'members', owner), { role: 'admin' }));
});

test('owner profile and onboarding restoration work during incomplete setup; peers and VPs cannot read onboarding', async () => {
  const owner = await seedMember(north, 'setup-owner');
  const peer = await seedMember(north, 'setup-peer');
  const vp = await seedMember(north, 'setup-vp', { role: 'vp' });
  await seedPublicProfile(north, owner);
  await seedDoc(`colleges/${north}/studentOnboarding/${owner}`, { profileComplete: true, introComplete: false, answers: ['private'] });

  await assertSucceeds(getDoc(publicProfileRef(user(owner), north, owner)));
  await assertSucceeds(getDoc(doc(user(owner), 'colleges', north, 'studentOnboarding', owner)));
  await assertFails(getDoc(publicProfileRef(user(peer), north, owner)));
  await assertFails(getDocs(collection(user(peer), 'colleges', north, 'publicProfiles')));
  await assertFails(getDoc(doc(user(peer), 'colleges', north, 'studentOnboarding', owner)));
  await assertFails(getDoc(doc(user(vp), 'colleges', north, 'studentOnboarding', owner)));
  await assertFails(getDoc(publicProfileRef(user(vp), north, vp)));
  await assertFails(updateDoc(doc(user(owner), 'colleges', north, 'studentOnboarding', owner), { introComplete: true }));
  await assertFails(getDoc(doc(user(owner), 'usernames', profile.username)));
  await assertFails(setDoc(doc(user(owner), 'usernames', profile.username), { uid: owner }));
});

test('pending, rejected and revoked students and VP owners cannot read public profiles or query peers', async () => {
  const pending = await seedMember(north, 'pending', { status: 'pending' });
  const rejected = await seedMember(north, 'rejected', { status: 'rejected' });
  const revoked = uid('revoked');
  const vp = await seedMember(north, 'vp-reader', { role: 'vp' });
  const peer = await seedMember(north, 'status-peer');
  await seedPublicProfile(north, pending);
  await seedPublicProfile(north, rejected);
  await seedPublicProfile(north, revoked);
  await seedPublicProfile(north, vp);
  await seedPublicProfile(north, peer);
  // A missing membership is the revoked state; no client mutation is used.

  for (const deniedUid of [pending, rejected, revoked, vp]) {
    const db = user(deniedUid);
    await assertFails(getDoc(publicProfileRef(db, north, deniedUid)), `${deniedUid} owner read`);
    await assertFails(getDoc(publicProfileRef(db, north, peer)), `${deniedUid} peer read`);
    await assertFails(getDocs(collection(db, 'colleges', north, 'publicProfiles')), `${deniedUid} list`);
  }
  await assertFails(getDoc(doc(user(rejected), 'colleges', north, 'studentOnboarding', rejected)));
});

test('approved and completed viewers still cannot directly read eligible or ineligible peer profiles or cross-college profiles', async () => {
  const viewer = await seedMember(north, 'complete-viewer');
  const eligible = await seedMember(north, 'eligible-target');
  const missingSetup = await seedMember(north, 'incomplete-target');
  const pending = await seedMember(north, 'pending-target', { status: 'pending' });
  const otherCollege = await seedMember(south, 'cross-college-target');
  await seedPublicProfile(north, viewer);
  await seedPublicProfile(north, eligible);
  await seedPublicProfile(north, missingSetup);
  await seedPublicProfile(north, pending);
  await seedPublicProfile(south, otherCollege);
  await seedDoc(`colleges/${north}/studentOnboarding/${viewer}`, { profileComplete: true, introComplete: true });
  await seedDoc(`colleges/${north}/studentOnboarding/${eligible}`, { profileComplete: true, introComplete: true });
  await seedDoc(`colleges/${north}/studentOnboarding/${pending}`, { profileComplete: true, introComplete: true });
  const db = user(viewer);
  await assertSucceeds(getDoc(publicProfileRef(db, north, viewer)));
  await assertFails(getDoc(publicProfileRef(db, north, eligible)));
  await assertFails(getDoc(publicProfileRef(db, north, missingSetup)));
  await assertFails(getDoc(publicProfileRef(db, north, pending)));
  await assertFails(getDoc(publicProfileRef(db, south, otherCollege)));
  await assertFails(getDocs(collection(db, 'colleges', north, 'publicProfiles')));
});

test('private answers and verification records remain owner-only and inaccessible to peers and VPs', async () => {
  const owner = await seedMember(north, 'private-owner');
  const peer = await seedMember(north, 'private-peer');
  const vp = await seedMember(north, 'private-vp', { role: 'vp' });
  await seedDoc(`colleges/${north}/studentOnboarding/${owner}`, { answers: ['raw DNA answer'], introComplete: true });
  const ownerDb = user(owner);
  await assertSucceeds(getDoc(doc(ownerDb, 'colleges', north, 'studentOnboarding', owner)));
  await assertFails(getDoc(doc(user(peer), 'colleges', north, 'studentOnboarding', owner)));
  await assertFails(getDoc(doc(user(vp), 'colleges', north, 'studentOnboarding', owner)));
  await assertFails(getDocs(collection(ownerDb, 'colleges', north, 'studentOnboarding')));
  await assertFails(updateDoc(doc(ownerDb, 'colleges', north, 'studentOnboarding', owner), { answers: ['forged'] }));

  const privateRecord = doc(ownerDb, 'privateUsers', owner);
  await assertSucceeds(setDoc(privateRecord, {
    originalName: 'Synthetic Example', phone: '555-0100', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  }));
  await assertSucceeds(getDoc(privateRecord));
  await assertFails(getDoc(doc(user(peer), 'privateUsers', owner)));
  await assertFails(getDoc(doc(user(vp), 'privateUsers', owner)));
  await assertFails(getDocs(collection(ownerDb, 'privateUsers')));
  await assertFails(updateDoc(privateRecord, { approvalStatus: 'approved' }));
  await assertFails(updateDoc(privateRecord, { role: 'admin' }));
  await assertFails(updateDoc(privateRecord, { idDocumentPath: 'verification/private.jpg' }));
});

test('verified email does not grant membership; client cannot self-approve or assign roles', async () => {
  const pending = await seedMember(north, 'email-pending', { status: 'pending' });
  const pendingDb = user(pending, { email: 'student@example.edu', email_verified: true });
  await assertFails(getDoc(publicProfileRef(pendingDb, north, pending)));
  await assertFails(setDoc(doc(pendingDb, 'colleges', north, 'members', pending), { status: 'approved', role: 'vp' }));
  await assertFails(setDoc(doc(pendingDb, 'colleges', north, 'members', uid('forged-member')), { status: 'approved', role: 'admin' }));
});

test('shared DNA direct reads require completed student access and never expose connection-only projections', async () => {
  const owner = await seedMember(north, 'shared-dna-owner');
  const reader = await seedMember(north, 'shared-dna-reader');
  const unrelated = await seedMember(north, 'shared-dna-unrelated');
  const incomplete = await seedMember(north, 'shared-dna-incomplete');
  const pending = await seedMember(north, 'shared-dna-pending', { status: 'pending' });
  const vp = await seedMember(north, 'shared-dna-vp', { role: 'vp' });
  const collegePath = `colleges/${north}/sharedDNA/${owner}/answers/style.q08`;
  const connectionsPath = `colleges/${north}/sharedDNA/${owner}/answers/style.q09`;
  const response = { questionId: 'style.q08', state: 'answered', text: 'explicit college answer' };
  await seedDoc(`colleges/${north}/studentOnboarding/${owner}`, { profileComplete: true, introComplete: true });
  await seedCompletedStudent(north, reader);
  await seedCompletedStudent(north, unrelated);
  await seedCompletedStudent(north, vp);
  await seedCompletedStudent(north, pending);
  await seedCompletedStudent(north, incomplete, false);
  await seedDoc(collegePath, { ownerUid: owner, collegeId: north, audience: 'college', response });
  await seedDoc(connectionsPath, { ownerUid: owner, collegeId: north, audience: 'connections', response, connectionGrants: { synthetic: { acceptedAt: new Date() } } });

  await assertSucceeds(getDoc(doc(user(reader), collegePath)));
  await assertSucceeds(getDoc(doc(user(owner), collegePath)));
  await assertSucceeds(getDoc(doc(user(unrelated), collegePath)));
  for (const denied of [incomplete, pending, vp])
    await assertFails(getDoc(doc(user(denied), collegePath)));
  await assertFails(getDoc(doc(user(reader), 'colleges', south, 'sharedDNA', owner, 'answers', 'style.q08')));
  await assertFails(getDoc(doc(user(reader), connectionsPath)));
  await assertFails(getDoc(doc(user(owner), connectionsPath)));
  await assertFails(getDocs(collection(user(reader), 'colleges', north, 'sharedDNA', owner, 'answers')));
  await assertFails(setDoc(doc(user(owner), connectionsPath), { audience: 'college' }));

  const forwardBlock = `colleges/${north}/studentBlocks/${owner}/targets/${reader}`;
  const reverseBlock = `colleges/${north}/studentBlocks/${reader}/targets/${owner}`;
  const privatePath = `colleges/${north}/privateDNA/${owner}`;
  await seedDoc(privatePath, { ownerUid: owner, collegeId: north, answers: ['private fixture'] });
  await seedDoc(forwardBlock, { blockerUid: owner, blockedUid: reader, collegeId: north });
  await assertFails(getDoc(doc(user(reader), collegePath)), 'a block in the owner-to-reader direction denies peer college-answer reads');
  await assertSucceeds(getDoc(doc(user(owner), privatePath)), 'blocking does not affect owner access to canonical private answers');
  await assertFails(getDoc(doc(user(reader), privatePath)));
  await assertFails(getDoc(doc(user(owner), forwardBlock)), 'blocker record is not directly readable');
  await assertFails(getDoc(doc(user(reader), forwardBlock)), 'blocker record is not readable by the blocked student');
  await assertFails(getDocs(collection(user(owner), 'colleges', north, 'studentBlocks', owner, 'targets')));
  await assertFails(getDocs(collection(user(reader), 'colleges', north, 'studentBlocks', owner, 'targets')));
  await assertFails(setDoc(doc(user(owner), `colleges/${north}/studentBlocks/${owner}/targets/${unrelated}`), { blockerUid: owner, blockedUid: unrelated, collegeId: north }));
  await testEnv.withSecurityRulesDisabled((context) => deleteDoc(doc(context.firestore(), forwardBlock)));
  await seedDoc(reverseBlock, { blockerUid: reader, blockedUid: owner, collegeId: north });
  await assertFails(getDoc(doc(user(reader), collegePath)), 'a block in the reader-to-owner direction also denies peer reads');
  await testEnv.withSecurityRulesDisabled((context) => deleteDoc(doc(context.firestore(), reverseBlock)));
  await assertSucceeds(getDoc(doc(user(reader), collegePath)), 'removing the block restores only existing college-audience access');
});

test('Tribe metadata and membership are callable-only with all client reads and writes denied', async () => {
  const eligible = await seedMember(north, 'tribe-owner');
  await seedCompletedStudent(north, eligible);
  const tribePath = `colleges/${north}/tribes/t_${runId}${'a'.repeat(58)}`;
  const memberPath = `${tribePath}/members/${eligible}`;
  await seedDoc(tribePath, {
    collegeId: north, name: 'Rules fixture', description: 'Synthetic only', category: 'study', artwork: 'study',
    ownerUid: eligible, status: 'active', memberCount: 1, createdAt: new Date(), updatedAt: new Date(),
  });
  await seedDoc(memberPath, { uid: eligible, role: 'owner', joinedAt: new Date() });
  const db = user(eligible);
  await assertFails(getDoc(doc(db, tribePath)));
  await assertFails(getDocs(collection(db, 'colleges', north, 'tribes')));
  await assertFails(getDoc(doc(db, memberPath)));
  await assertFails(getDocs(collection(db, 'colleges', north, 'tribes', tribePath.split('/').at(-1), 'members')));
  await assertFails(setDoc(doc(db, tribePath), { name: 'Forged Tribe', status: 'active', ownerUid: eligible, memberCount: 999 }));
  await assertFails(setDoc(doc(db, memberPath.replace(eligible, uid('forged'))), { uid: uid('forged'), role: 'owner' }));
});
