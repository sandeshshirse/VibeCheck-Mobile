const { initializeApp } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { FieldValue, Timestamp, getFirestore } = require('firebase-admin/firestore');

const projectId = process.env.GCLOUD_PROJECT || process.env.FIREBASE_PROJECT || '';
if (projectId !== 'demo-vibecheck-local') throw new Error('Refusing to seed anything except demo-vibecheck-local.');
if (!process.env.FIREBASE_AUTH_EMULATOR_HOST || !process.env.FIRESTORE_EMULATOR_HOST) {
  throw new Error('Start the Auth and Firestore emulators before running this seed script.');
}

initializeApp({ projectId });
const auth = getAuth();
const db = getFirestore();
const password = 'VibeCheckLocal-2026!'; // Non-secret synthetic fixture accepted only by the demo Auth emulator.
const accounts = [
  { email: 'student@demo.vibecheck.test', displayName: 'Local Student Fixture' },
  { email: 'vp@demo.vibecheck.test', displayName: 'Local College VP Fixture' },
  { email: 'other@demo.vibecheck.test', displayName: 'Other Synthetic Student' },
];

async function upsertAccount(account) {
  try {
    const existing = await auth.getUserByEmail(account.email);
    return auth.updateUser(existing.uid, { password, displayName: account.displayName, emailVerified: false });
  } catch (error) {
    if (error.code !== 'auth/user-not-found') throw error;
    return auth.createUser({ ...account, password, emailVerified: false });
  }
}

async function main() {
  const [student, vp, other] = await Promise.all(accounts.map(upsertAccount));
  const collegeId = 'demo-campus';
  const now = FieldValue.serverTimestamp();
  if (process.argv.includes('--reset-student')) {
    // Explicit fixture reset for repeatable browser tests; guarded demo only.
    const claims = await db.collection('usernames').where('uid', '==', student.uid).get();
    await Promise.all([
      ...['members', 'enrollments', 'studentOnboarding', 'publicProfiles'].map((collection) => db.doc(`colleges/${collegeId}/${collection}/${student.uid}`).delete()),
      ...claims.docs.map((claim) => claim.ref.delete()),
    ]);
  }
  await db.doc(`collegeDirectory/${collegeId}`).set({
    name: 'VibeCheck Synthetic Campus', label: 'DEMO CAMPUS', city: 'Local emulator',
    emailDomain: 'demo.vibecheck.test', active: true,
  });
  await db.doc(`collegeEmailVerifications/${student.uid}`).set({
    uid: student.uid, collegeId, email: 'student@demo.vibecheck.test', status: 'verified',
    verifiedAt: now, expiresAt: Timestamp.fromDate(new Date(Date.now() + 24 * 60 * 60 * 1000)),
  });
  await db.doc(`colleges/${collegeId}/members/${vp.uid}`).set({
    collegeId, uid: vp.uid, status: 'approved', role: 'vp', isCreator: true, updatedAt: now,
  });
  await db.doc(`colleges/${collegeId}/members/${other.uid}`).set({ collegeId, uid: other.uid, status: 'approved', role: 'student', updatedAt: now });
  const signIn = await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: other.email, password, returnSecureToken: true }) });
  const session = await signIn.json();
  if (!session.idToken) throw new Error('Synthetic fixture authentication failed.');
  const saved = await fetch(`http://127.0.0.1:5001/${projectId}/us-central1/saveStudentProfile`, { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${session.idToken}` }, body: JSON.stringify({ data: { collegeId, username: 'campusfriend', displayName: 'Other Synthetic Student', bio: 'Synthetic conflict fixture', avatar: 1 } }) });
  if (!saved.ok) throw new Error('Synthetic username-conflict fixture could not be prepared.');
  console.log(JSON.stringify({
    projectId,
    college: { id: collegeId, name: 'VibeCheck Synthetic Campus' },
    accounts: [
      { role: 'student', email: accounts[0].email },
      { role: 'vp', email: accounts[1].email },
      { role: 'approved student; intro incomplete; campusfriend reserved', email: accounts[2].email },
    ],
    note: 'Synthetic Auth users and emulator-only Admin records are ready. The local test password is not printed. These are not real college verification or cloud memberships; no ID image was uploaded.',
  }, null, 2));
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
