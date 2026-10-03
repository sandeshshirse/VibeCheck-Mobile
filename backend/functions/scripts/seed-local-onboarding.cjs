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
  const [student, vp] = await Promise.all(accounts.map(upsertAccount));
  const collegeId = 'demo-campus';
  const now = FieldValue.serverTimestamp();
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
  console.log(JSON.stringify({
    projectId,
    college: { id: collegeId, name: 'VibeCheck Synthetic Campus' },
    accounts: [
      { role: 'student', email: accounts[0].email },
      { role: 'vp', email: accounts[1].email },
    ],
    note: 'Synthetic Auth users and emulator-only Admin records are ready. The local test password is not printed. These are not real college verification or cloud memberships; no ID image was uploaded.',
  }, null, 2));
}

main().catch((error) => { console.error(error.message); process.exitCode = 1; });
