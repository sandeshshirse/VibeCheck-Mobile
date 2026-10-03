const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { FieldValue } = require('firebase-admin/firestore');
const catalogue = require('./intro-vibe.json');

function summaryFor(answers) {
  const counts = new Map();
  answers.forEach((answer, index) => {
    const option = catalogue.questions[index].options.find((x) => x.id === answer.optionId);
    counts.set(option.tag, (counts.get(option.tag) || 0) + 1);
  });
  const tags = [...counts].sort((a, b) => b[1] - a[1]).map(([tag, count]) => ({ tag, count }));
  return { version: catalogue.version, answeredCount: 6, tags, completedCategoryIds: [], text: `Your six choices highlight ${tags.map((x) => x.tag).join(', ')}.` };
}

function inputFor(request, allowed) {
  if (!request.auth?.uid) throw new HttpsError('unauthenticated', 'Sign in before continuing.');
  const data = request.data;
  if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).some((key) => !allowed.includes(key))) {
    throw new HttpsError('invalid-argument', 'Only the documented profile or quiz fields are accepted.');
  }
  if (typeof data.collegeId !== 'string' || !/^[a-z0-9-]{2,64}$/.test(data.collegeId)) throw new HttpsError('invalid-argument', 'Choose a valid college.');
  return { uid: request.auth.uid, data };
}

async function approvedStudent(transaction, db, collegeId, uid) {
  const member = await transaction.get(db.doc(`colleges/${collegeId}/members/${uid}`));
  if (!member.exists || member.get('status') !== 'approved' || member.get('role') !== 'student') {
    throw new HttpsError('permission-denied', 'An approved student membership in this college is required.');
  }
}

module.exports = function studentSetupHandlers(db) {
  return {
    saveStudentProfile: onCall(async (request) => {
      const { uid, data } = inputFor(request, ['collegeId', 'username', 'displayName', 'bio', 'avatar']);
      if (typeof data.username !== 'string' || !/^[a-z]{4,20}$/.test(data.username)) throw new HttpsError('invalid-argument', 'Use 4–20 lowercase letters only for your username.');
      if (typeof data.displayName !== 'string' || !data.displayName.trim() || data.displayName.trim().length > 40) throw new HttpsError('invalid-argument', 'Enter a public display name of 1–40 characters.');
      if (typeof data.bio !== 'string' || data.bio.length > 140) throw new HttpsError('invalid-argument', 'Your bio must be at most 140 characters.');
      if (!Number.isInteger(data.avatar) || data.avatar < 0 || data.avatar > 8) throw new HttpsError('invalid-argument', 'Choose a preset avatar.');
      const profile = { username: data.username, displayName: data.displayName.trim(), bio: data.bio.trim(), avatar: data.avatar };
      const ref = db.doc(`colleges/${data.collegeId}/studentOnboarding/${uid}`);
      const reservation = db.doc(`usernames/${profile.username}`);
      return db.runTransaction(async (tx) => {
        await approvedStudent(tx, db, data.collegeId, uid);
        const [saved, claim] = await Promise.all([tx.get(ref), tx.get(reservation)]);
        if (claim.exists && claim.get('uid') !== uid) throw new HttpsError('already-exists', 'That username is already taken. Choose another.');
        if (saved.exists && saved.get('profile.username') !== profile.username) throw new HttpsError('failed-precondition', 'Username changes are not available in this milestone.');
        tx.set(reservation, { uid }, { merge: false });
        tx.set(db.doc(`colleges/${data.collegeId}/publicProfiles/${uid}`), {
          username: profile.username, displayName: profile.displayName, bio: profile.bio,
          avatar: `preset-${profile.avatar}`, sharedTraits: [], updatedAt: FieldValue.serverTimestamp(),
        });
        tx.set(ref, {
          ...(saved.exists ? saved.data() : { version: catalogue.version, answers: [], revision: 0, introComplete: false, summary: null }),
          profile, profileComplete: true, updatedAt: FieldValue.serverTimestamp(),
        });
        return { saved: true };
      });
    }),
    saveIntroVibeAnswer: onCall(async (request) => {
      const { uid, data } = inputFor(request, ['collegeId', 'version', 'questionId', 'optionId', 'expectedRevision']);
      const index = catalogue.questions.findIndex((q) => q.id === data.questionId);
      if (data.version !== catalogue.version || index < 0 || !catalogue.questions[index].options.some((o) => o.id === data.optionId) || !Number.isInteger(data.expectedRevision)) {
        throw new HttpsError('invalid-argument', 'Choose a valid question and answer from the current introductory test.');
      }
      const ref = db.doc(`colleges/${data.collegeId}/studentOnboarding/${uid}`);
      return db.runTransaction(async (tx) => {
        await approvedStudent(tx, db, data.collegeId, uid);
        const saved = await tx.get(ref);
        if (!saved.exists || !saved.get('profileComplete') || saved.get('introComplete')) throw new HttpsError('failed-precondition', 'Save your profile first; completed introductory tests cannot be edited here.');
        const state = saved.data();
        if (index > state.answers.length) throw new HttpsError('failed-precondition', 'Answer each question in order.');
        if (state.answers[index]?.optionId === data.optionId) return { saved: true, duplicate: true };
        if (state.revision !== data.expectedRevision) throw new HttpsError('aborted', 'Your answers changed in another session. Refresh and retry.');
        const answers = [...state.answers];
        answers[index] = { questionId: data.questionId, optionId: data.optionId };
        tx.update(ref, { answers, revision: state.revision + 1, summary: answers.length === 6 ? summaryFor(answers) : null, updatedAt: FieldValue.serverTimestamp() });
        return { saved: true };
      });
    }),
    completeIntroVibe: onCall(async (request) => {
      const { uid, data } = inputFor(request, ['collegeId', 'version']);
      if (data.version !== catalogue.version) throw new HttpsError('invalid-argument', 'Use the current introductory test version.');
      const ref = db.doc(`colleges/${data.collegeId}/studentOnboarding/${uid}`);
      return db.runTransaction(async (tx) => {
        await approvedStudent(tx, db, data.collegeId, uid);
        const saved = await tx.get(ref);
        if (!saved.exists || !saved.get('profileComplete') || saved.get('answers').length !== 6) throw new HttpsError('failed-precondition', 'Save your profile and all six answers before continuing.');
        const summary = summaryFor(saved.get('answers'));
        tx.update(ref, { introComplete: true, summary, updatedAt: FieldValue.serverTimestamp() });
        return { saved: true };
      });
    }),
  };
};
module.exports.summaryFor = summaryFor;
