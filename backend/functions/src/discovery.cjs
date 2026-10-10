const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { FieldPath } = require('firebase-admin/firestore');
const { readPairBlocks } = require('./blocking.cjs');

function validateRequest(request, allowedFields) {
  // This slice is deliberately available only on the local demo backend.
  if (
    process.env.GCLOUD_PROJECT !== 'demo-vibecheck-local' ||
    !process.env.FIRESTORE_EMULATOR_HOST
  ) {
    throw new HttpsError(
      'failed-precondition',
      'Student discovery is available only in the local demo.'
    );
  }

  if (!request.auth?.uid) {
    throw new HttpsError('unauthenticated', 'Sign in before browsing.');
  }

  const data = request.data;
  if (
    !data ||
    typeof data !== 'object' ||
    Array.isArray(data) ||
    Object.keys(data).some((key) => !allowedFields.includes(key))
  ) {
    throw new HttpsError('invalid-argument', 'Invalid directory request.');
  }

  if (
    typeof data.collegeId !== 'string' ||
    !/^[a-z0-9-]{2,64}$/.test(data.collegeId)
  ) {
    throw new HttpsError('invalid-argument', 'Choose a valid college.');
  }

  return { uid: request.auth.uid, data };
}

function validUid(value) {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= 128 &&
    !value.includes('/') &&
    value !== '.' &&
    value !== '..'
  );
}

function approvedStudent(snapshot) {
  return (
    snapshot.exists &&
    snapshot.get('status') === 'approved' &&
    snapshot.get('role') === 'student'
  );
}

function completedSetup(snapshot) {
  return (
    snapshot.exists &&
    snapshot.get('profileComplete') === true &&
    snapshot.get('introComplete') === true
  );
}

function publicCard(snapshot) {
  if (!snapshot.exists) return null;
  const profile = snapshot.data();

  if (
    typeof profile.username !== 'string' ||
    typeof profile.displayName !== 'string' ||
    typeof profile.bio !== 'string' ||
    typeof profile.avatar !== 'string' ||
    !/^preset-[0-8]$/.test(profile.avatar)
  ) {
    return null;
  }

  // Explicit allowlist: never return the original document wholesale.
  return {
    uid: snapshot.id,
    username: profile.username,
    displayName: profile.displayName,
    bio: profile.bio,
    avatar: profile.avatar,
  };
}

module.exports = function discoveryHandlers(db) {
  async function authorize(tx, collegeId, uid) {
    const member = await tx.get(
      db.doc(`colleges/${collegeId}/members/${uid}`)
    );
    const setup = await tx.get(
      db.doc(`colleges/${collegeId}/studentOnboarding/${uid}`)
    );

    if (!approvedStudent(member) || !completedSetup(setup)) {
      throw new HttpsError(
        'permission-denied',
        'Complete onboarding with an approved student membership first.'
      );
    }
  }

  return {
    listDiscoverStudents: onCall(async (request) => {
      const { uid, data } = validateRequest(request, [
        'collegeId',
        'cursor',
      ]);

      if (data.cursor !== undefined && !validUid(data.cursor)) {
        throw new HttpsError('invalid-argument', 'Invalid page cursor.');
      }

      return db.runTransaction(async (tx) => {
        await authorize(tx, data.collegeId, uid);

        let query = db
          .collection(`colleges/${data.collegeId}/publicProfiles`)
          .orderBy(FieldPath.documentId())
          .limit(20);

        if (data.cursor !== undefined) {
          query = query.startAfter(data.cursor);
        }

        const page = await tx.get(query);
        const students = [];

        for (const profile of page.docs) {
          if (profile.id === uid) continue;

          const [blocks, member, setup] = await Promise.all([
            readPairBlocks(tx, db, data.collegeId, uid, profile.id),
            tx.get(db.doc(`colleges/${data.collegeId}/members/${profile.id}`)),
            tx.get(db.doc(`colleges/${data.collegeId}/studentOnboarding/${profile.id}`)),
          ]);

          const card = publicCard(profile);
          if (
            approvedStudent(member) &&
            completedSetup(setup) &&
            !blocks.blocked &&
            card
          ) {
            students.push(card);
          }
        }

        return {
          students,
          // Cursor follows scanned records, including excluded profiles.
          nextCursor:
            page.size === 20 ? page.docs[page.size - 1].id : null,
        };
      });
    }),

    getDiscoverStudent: onCall(async (request) => {
      const { uid, data } = validateRequest(request, [
        'collegeId',
        'studentUid',
      ]);

      if (!validUid(data.studentUid)) {
        throw new HttpsError('invalid-argument', 'Invalid student.');
      }

      return db.runTransaction(async (tx) => {
        await authorize(tx, data.collegeId, uid);

        const [blocks, member, setup, profile] = await Promise.all([
          readPairBlocks(tx, db, data.collegeId, uid, data.studentUid),
          tx.get(db.doc(`colleges/${data.collegeId}/members/${data.studentUid}`)),
          tx.get(db.doc(`colleges/${data.collegeId}/studentOnboarding/${data.studentUid}`)),
          tx.get(db.doc(`colleges/${data.collegeId}/publicProfiles/${data.studentUid}`)),
        ]);

        const student = publicCard(profile);
        if (
          !approvedStudent(member) ||
          !completedSetup(setup) ||
          blocks.blocked ||
          !student
        ) {
          throw new HttpsError(
            'not-found',
            'This student profile is unavailable.'
          );
        }

        return { student };
      });
    }),
  };
};
