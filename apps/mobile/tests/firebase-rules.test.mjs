import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, beforeEach, test } from 'node:test';
import { assertFails, assertSucceeds, initializeTestEnvironment } from '@firebase/rules-unit-testing';
import { collection, doc, getDoc, getDocs, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectId = 'demo-vibecheck-local';
const profile = {
  username: 'campusfriend',
  avatar: null,
  bio: 'A short public bio',
  sharedTraits: ['curious'],
  updatedAt: serverTimestamp(),
};

let testEnv;

before(async () => {
  testEnv = await initializeTestEnvironment({
    projectId,
    firestore: {
      host: '127.0.0.1',
      port: 8080,
      rules: readFileSync(path.resolve(here, '..', '..', '..', 'backend', 'firebase', 'firestore.rules'), 'utf8'),
    },
  });
});

beforeEach(async () => testEnv.clearFirestore());
after(async () => testEnv?.cleanup());

async function seedMembers(entries) {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const firestore = context.firestore();
    await Promise.all(
      entries.map(({ collegeId, uid, status = 'approved', role = 'student' }) =>
        setDoc(doc(firestore, 'colleges', collegeId, 'members', uid), { status, role }),
      ),
    );
  });
}

function user(uid, token = {}) {
  return testEnv.authenticatedContext(uid, token).firestore();
}

test('unauthenticated clients cannot read private profiles, college profiles, or memberships', async () => {
  const db = testEnv.unauthenticatedContext().firestore();
  await assertFails(getDoc(doc(db, 'privateUsers', 'alice')));
  await assertFails(getDoc(doc(db, 'colleges', 'north', 'publicProfiles', 'alice')));
  await assertFails(getDoc(doc(db, 'colleges', 'north', 'members', 'alice')));
  await assertFails(setDoc(doc(db, 'colleges', 'north', 'publicProfiles', 'alice'), profile));
  await assertFails(setDoc(doc(db, 'privateUsers', 'alice'), {
    originalName: 'Alice Example', phone: '555-0000', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  }));
  await assertFails(getDoc(doc(db, 'collegeDirectory', 'north')));
  await assertFails(getDoc(doc(db, 'colleges', 'north', 'enrollments', 'alice')));
  await assertFails(setDoc(doc(db, 'collegeEmailVerifications', 'alice'), { status: 'verified' }));
});

test('approved members read college profiles but all profile writes require trusted username transactions', async () => {
  await seedMembers([
    { collegeId: 'north', uid: 'alice' },
    { collegeId: 'north', uid: 'bob' },
  ]);
  const aliceDb = user('alice');
  await testEnv.withSecurityRulesDisabled((context) => setDoc(doc(context.firestore(), 'colleges', 'north', 'publicProfiles', 'alice'), { ...profile, updatedAt: new Date() }));
  await assertFails(setDoc(doc(aliceDb, 'colleges', 'north', 'publicProfiles', 'alice'), profile));
  await assertSucceeds(getDoc(doc(aliceDb, 'colleges', 'north', 'publicProfiles', 'alice')));
  await assertFails(updateDoc(doc(aliceDb, 'colleges', 'north', 'publicProfiles', 'alice'), {
    bio: 'Updated public bio',
    updatedAt: serverTimestamp(),
  }));
  await assertFails(setDoc(doc(aliceDb, 'colleges', 'north', 'publicProfiles', 'alice'), {
    ...profile,
    phone: '555-0000',
  }));
  await assertFails(setDoc(doc(aliceDb, 'colleges', 'north', 'publicProfiles', 'alice'), {
    ...profile,
    idDocumentPath: 'verification/alice/id.jpg',
  }));
  await assertFails(setDoc(doc(aliceDb, 'colleges', 'north', 'publicProfiles', 'bob'), profile));
  await assertFails(updateDoc(doc(aliceDb, 'colleges', 'north', 'members', 'alice'), { role: 'vp' }));
  await assertFails(updateDoc(doc(aliceDb, 'colleges', 'north', 'members', 'alice'), { role: 'admin' }));
});
test('introductory answers, completion and username reservations are private and server-controlled', async () => {
  await seedMembers([{ collegeId: 'north', uid: 'alice' }, { collegeId: 'north', uid: 'bob' }, { collegeId: 'north', uid: 'vp', role: 'vp' }]);
  await testEnv.withSecurityRulesDisabled((context) => setDoc(doc(context.firestore(), 'colleges', 'north', 'studentOnboarding', 'alice'), { answers: ['private'], introComplete: true }));
  await assertSucceeds(getDoc(doc(user('alice'), 'colleges', 'north', 'studentOnboarding', 'alice')));
  await assertFails(getDoc(doc(user('bob'), 'colleges', 'north', 'studentOnboarding', 'alice')));
  await assertFails(getDoc(doc(user('vp'), 'colleges', 'north', 'studentOnboarding', 'alice')));
  await assertFails(getDoc(doc(user('vp'), 'colleges', 'north', 'studentOnboarding', 'vp')));
  await assertFails(getDoc(doc(testEnv.unauthenticatedContext().firestore(), 'colleges', 'north', 'studentOnboarding', 'alice')));
  await assertFails(updateDoc(doc(user('alice'), 'colleges', 'north', 'studentOnboarding', 'alice'), { introComplete: true }));
  await assertFails(getDoc(doc(user('alice'), 'usernames', 'campusfriend')));
  await assertFails(setDoc(doc(user('alice'), 'usernames', 'campusfriend'), { uid: 'alice' }));
  await seedMembers([{ collegeId: 'north', uid: 'alice', status: 'rejected' }]);
  await assertFails(getDoc(doc(user('alice'), 'colleges', 'north', 'studentOnboarding', 'alice')));
});

test('private records are owner-only and cannot contain membership or ID fields', async () => {
  const aliceDb = user('alice');
  const privateRecord = doc(aliceDb, 'privateUsers', 'alice');
  await assertSucceeds(setDoc(privateRecord, {
    originalName: 'Alice Example', phone: '555-0000', createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
  }));
  await assertSucceeds(getDoc(privateRecord));
  await assertFails(getDoc(doc(user('bob'), 'privateUsers', 'alice')));
  await assertFails(getDocs(collection(user('alice'), 'privateUsers')));
  await assertFails(updateDoc(privateRecord, { approvalStatus: 'approved' }));
  await assertFails(updateDoc(privateRecord, { role: 'admin' }));
  await assertFails(updateDoc(privateRecord, { idDocumentPath: 'verification/alice/id.jpg' }));
});

test('verified Google email does not grant college membership or bypass pending status', async () => {
  await seedMembers([{ collegeId: 'north', uid: 'pending-student', status: 'pending' }]);
  const pendingDb = user('pending-student', { email: 'student@example.edu', email_verified: true });
  await assertFails(getDoc(doc(pendingDb, 'colleges', 'north', 'publicProfiles', 'alice')));
  await assertFails(setDoc(doc(pendingDb, 'colleges', 'north', 'members', 'pending-student'), {
    status: 'approved', role: 'vp',
  }));
});

test('approved college access is isolated and users cannot create or self-approve membership', async () => {
  await seedMembers([
    { collegeId: 'north', uid: 'alice' },
    { collegeId: 'south', uid: 'bob' },
  ]);
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const firestore = context.firestore();
    await setDoc(doc(firestore, 'colleges', 'south', 'publicProfiles', 'bob'), {
      ...profile,
      updatedAt: new Date(),
    });
  });

  const aliceDb = user('alice');
  await assertFails(getDoc(doc(aliceDb, 'colleges', 'south', 'publicProfiles', 'bob')));
  await assertSucceeds(getDoc(doc(aliceDb, 'colleges', 'north', 'members', 'alice')));
  await assertFails(setDoc(doc(aliceDb, 'colleges', 'north', 'members', 'alice'), {
    status: 'approved', role: 'vp',
  }));
  await assertFails(setDoc(doc(aliceDb, 'colleges', 'north', 'members', 'new-user'), {
    status: 'approved', role: 'admin',
  }));
  await assertFails(getDoc(doc(aliceDb, 'colleges', 'north', 'enrollments', 'alice')));
  await assertFails(setDoc(doc(aliceDb, 'colleges', 'north', 'enrollments', 'alice'), { status: 'approved' }));
  await assertFails(getDoc(doc(aliceDb, 'collegeEmailVerifications', 'alice')));
});
