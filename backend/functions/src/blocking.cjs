const { FieldValue, FieldPath } = require('firebase-admin/firestore');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { createHash } = require('node:crypto');

function fail(code, message) { throw new HttpsError(code, message); }
function validUid(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value) && value !== '.' && value !== '..';
}
function pairId(collegeId, a, b) {
  const [left, right] = [a, b].sort();
  return createHash('sha256').update(`${collegeId}\0${left}\0${right}`).digest('hex');
}
function blockRef(db, collegeId, blockerUid, blockedUid) {
  return db.doc(`colleges/${collegeId}/studentBlocks/${blockerUid}/targets/${blockedUid}`);
}
async function readPairBlocks(tx, db, collegeId, a, b) {
  const [ab, ba] = await Promise.all([
    tx.get(blockRef(db, collegeId, a, b)),
    tx.get(blockRef(db, collegeId, b, a)),
  ]);
  return { blocked: ab.exists || ba.exists, ab, ba };
}
function blockedFailure() { fail('not-found', 'This student is unavailable.'); }

module.exports = function blockingHandlers(db) {
  function validate(request, fields) {
    if (process.env.GCLOUD_PROJECT !== 'demo-vibecheck-local' || !process.env.FIRESTORE_EMULATOR_HOST)
      fail('failed-precondition', 'Student blocking is available only in the local demo.');
    const uid = request.auth?.uid;
    if (!uid) fail('unauthenticated', 'Sign in before managing blocked students.');
    const data = request.data;
    if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).some((key) => !fields.includes(key)))
      fail('invalid-argument', 'Invalid blocking request.');
    if (typeof data.collegeId !== 'string' || !/^[a-z0-9-]{2,64}$/.test(data.collegeId))
      fail('invalid-argument', 'Choose a valid college.');
    return { uid, data };
  }
  function approved(member) { return member.exists && member.get('status') === 'approved' && member.get('role') === 'student'; }
  function complete(setup) { return setup.exists && setup.get('profileComplete') === true && setup.get('introComplete') === true; }
  async function authorize(tx, collegeId, blockerUid, blockedUid, checkTarget = true) {
    const uids = checkTarget ? [blockerUid, blockedUid] : [blockerUid];
    const docs = await Promise.all(uids.flatMap((uid) => [
      tx.get(db.doc(`colleges/${collegeId}/members/${uid}`)),
      tx.get(db.doc(`colleges/${collegeId}/studentOnboarding/${uid}`)),
    ]));
    for (let i = 0; i < uids.length; i += 1)
      if (!approved(docs[i * 2]) || !complete(docs[i * 2 + 1]))
        fail('permission-denied', 'Eligible approved student access is required.');
  }
  function card(snapshot) {
    if (!snapshot.exists) return null;
    const p = snapshot.data();
    if (typeof p.username !== 'string' || !/^[a-z]{4,20}$/.test(p.username) ||
        typeof p.displayName !== 'string' || typeof p.bio !== 'string' ||
        typeof p.avatar !== 'string' || !/^preset-[0-8]$/.test(p.avatar)) return null;
    return { uid: snapshot.id, username: p.username, displayName: p.displayName, bio: p.bio, avatar: p.avatar };
  }
  return {
    blockStudent: onCall(async (request) => {
      const { uid, data } = validate(request, ['collegeId', 'targetUid']);
      if (!validUid(data.targetUid) || data.targetUid === uid) fail('invalid-argument', 'Choose a different valid student.');
      const ref = blockRef(db, data.collegeId, uid, data.targetUid);
      const relationship = db.doc(`colleges/${data.collegeId}/connections/${pairId(data.collegeId, uid, data.targetUid)}`);
      return db.runTransaction(async (tx) => {
        await authorize(tx, data.collegeId, uid, data.targetUid);
        const [block, pair] = await Promise.all([tx.get(ref), tx.get(relationship)]);
        let created = false;
        if (!block.exists) {
          tx.create(ref, { blockerUid: uid, blockedUid: data.targetUid, collegeId: data.collegeId, createdAt: FieldValue.serverTimestamp() });
          created = true;
        }
        if (pair.exists) tx.delete(relationship);
        return { blocked: true, duplicate: !created, removedRelationship: pair.exists };
      });
    }),
    listBlockedStudents: onCall(async (request) => {
      const { uid, data } = validate(request, ['collegeId', 'cursor']);
      if (data.cursor !== undefined && !validUid(data.cursor)) fail('invalid-argument', 'Invalid blocked-student cursor.');
      return db.runTransaction(async (tx) => {
        await authorize(tx, data.collegeId, uid, uid, false);
        let query = db.collection(`colleges/${data.collegeId}/studentBlocks/${uid}/targets`).orderBy(FieldPath.documentId()).limit(100);
        if (data.cursor !== undefined) query = query.startAfter(data.cursor);
        const page = await tx.get(query);
        const rows = [];
        for (const doc of page.docs) {
          if (doc.get('blockerUid') !== uid || doc.get('blockedUid') !== doc.id || doc.get('collegeId') !== data.collegeId) continue;
          const profile = await tx.get(db.doc(`colleges/${data.collegeId}/publicProfiles/${doc.id}`));
          rows.push({ uid: doc.id, student: card(profile), createdAt: doc.get('createdAt')?.toDate?.().toISOString?.() ?? null });
        }
        return { blocked: rows, nextCursor: page.size === 100 ? page.docs[page.size - 1].id : null };
      });
    }),
    unblockStudent: onCall(async (request) => {
      const { uid, data } = validate(request, ['collegeId', 'targetUid']);
      if (!validUid(data.targetUid) || data.targetUid === uid) fail('invalid-argument', 'Choose a different valid student.');
      const ref = blockRef(db, data.collegeId, uid, data.targetUid);
      return db.runTransaction(async (tx) => {
        // Target eligibility/profile is intentionally not required: an absent,
        // revoked or otherwise ineligible target must not trap the owner.
        await authorize(tx, data.collegeId, uid, data.targetUid, false);
        const block = await tx.get(ref);
        if (!block.exists) return { unblocked: true, duplicate: true };
        if (block.get('blockerUid') !== uid || block.get('blockedUid') !== data.targetUid || block.get('collegeId') !== data.collegeId)
          fail('permission-denied', 'This block record is unavailable.');
        tx.delete(ref);
        return { unblocked: true, duplicate: false };
      });
    }),
  };
};

module.exports.blockRef = blockRef;
module.exports.readPairBlocks = readPairBlocks;
module.exports.blockedFailure = blockedFailure;
