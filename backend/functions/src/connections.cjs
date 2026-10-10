const { createHash } = require('node:crypto');
const { FieldPath, FieldValue } = require('firebase-admin/firestore');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { readPairBlocks, blockedFailure } = require('./blocking.cjs');

const PAGE_SIZE = 40;
const STATES = new Set(['pending', 'accepted', 'declined', 'cancelled', 'removed']);

function fail(code, message) {
  throw new HttpsError(code, message);
}

function validate(request, fields) {
  if (process.env.GCLOUD_PROJECT !== 'demo-vibecheck-local' || !process.env.FIRESTORE_EMULATOR_HOST) {
    fail('failed-precondition', 'Connections are available only in the local demo.');
  }
  const uid = request.auth?.uid;
  if (!uid) fail('unauthenticated', 'Sign in before managing connections.');
  const data = request.data;
  if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).some((key) => !fields.includes(key))) {
    fail('invalid-argument', 'Invalid connection request.');
  }
  if (typeof data.collegeId !== 'string' || !/^[a-z0-9-]{2,64}$/.test(data.collegeId)) {
    fail('invalid-argument', 'Choose a valid college.');
  }
  return { uid, data };
}

function validUid(value) {
  return typeof value === 'string' && value.length > 0 && value.length <= 128 && !value.includes('/') && value !== '.' && value !== '..';
}

function pairIdentity(collegeId, uidA, uidB) {
  const participants = [uidA, uidB].sort();
  const id = createHash('sha256').update(`${collegeId}\0${participants[0]}\0${participants[1]}`).digest('hex');
  return { id, participants };
}

function approvedStudent(member) {
  return member.exists && member.get('status') === 'approved' && member.get('role') === 'student';
}

function completedSetup(setup) {
  return setup.exists && setup.get('profileComplete') === true && setup.get('introComplete') === true;
}

function publicCard(snapshot) {
  if (!snapshot.exists) return null;
  const profile = snapshot.data();
  if (typeof profile.username !== 'string' || !/^[a-z]{4,20}$/.test(profile.username) ||
      typeof profile.displayName !== 'string' || !profile.displayName.trim() ||
      typeof profile.bio !== 'string' || typeof profile.avatar !== 'string' || !/^preset-[0-8]$/.test(profile.avatar)) return null;
  return { uid: snapshot.id, username: profile.username, displayName: profile.displayName, bio: profile.bio, avatar: profile.avatar };
}

function relationshipRecord(snapshot, collegeId, actorUid) {
  if (!snapshot.exists) return null;
  const record = snapshot.data();
  const participants = Array.isArray(record.participantUids) ? [...record.participantUids].sort() : [];
  if (record.collegeId !== collegeId || !Array.isArray(record.participantUids) || participants.length !== 2 ||
      record.participantUids.some((uid) => !validUid(uid)) ||
      record.participantUids[0] === record.participantUids[1] ||
      !STATES.has(record.status) || !participants.includes(actorUid) ||
      !participants.includes(record.senderUid) || !participants.includes(record.recipientUid) ||
      record.senderUid === record.recipientUid) {
    fail('failed-precondition', 'This connection record could not be validated.');
  }
  return record;
}

function timestamp(value) {
  return value?.toDate?.().toISOString?.() ?? null;
}

module.exports = function connectionHandlers(db) {
  async function authorizeStudent(tx, collegeId, uid) {
    const [member, setup] = await Promise.all([
      tx.get(db.doc(`colleges/${collegeId}/members/${uid}`)),
      tx.get(db.doc(`colleges/${collegeId}/studentOnboarding/${uid}`)),
    ]);
    if (!approvedStudent(member) || !completedSetup(setup)) {
      fail('permission-denied', 'An approved student with completed onboarding is required.');
    }
  }

  async function authorizePair(tx, collegeId, actorUid, otherUid) {
    if (!validUid(otherUid) || otherUid === actorUid) fail('invalid-argument', 'Choose a different valid student.');
    const identities = [actorUid, otherUid];
    const snapshots = await Promise.all(identities.flatMap((uid) => [
      tx.get(db.doc(`colleges/${collegeId}/members/${uid}`)),
      tx.get(db.doc(`colleges/${collegeId}/studentOnboarding/${uid}`)),
    ]));
    for (let i = 0; i < identities.length; i += 1) {
      if (!approvedStudent(snapshots[i * 2]) || !completedSetup(snapshots[i * 2 + 1])) {
        fail('permission-denied', 'Both people must be approved students with completed onboarding in this college.');
      }
    }
  }

  return {
    sendConnectionRequest: onCall(async (request) => {
      const { uid, data } = validate(request, ['collegeId', 'targetUid']);
      await authorizeRequestUid(data.targetUid);
      const pair = pairIdentity(data.collegeId, uid, data.targetUid);
      const ref = db.doc(`colleges/${data.collegeId}/connections/${pair.id}`);
      return db.runTransaction(async (tx) => {
        await authorizePair(tx, data.collegeId, uid, data.targetUid);
        const blocks = await readPairBlocks(tx, db, data.collegeId, uid, data.targetUid);
        const current = await tx.get(ref);
        if (blocks.blocked) blockedFailure();
        const record = relationshipRecord(current, data.collegeId, uid);
        if (record?.status === 'accepted') return { status: 'accepted', duplicate: true, reciprocal: false };
        if (record?.status === 'pending' && record.senderUid === uid && record.recipientUid === data.targetUid) {
          return { status: 'pending', duplicate: true, reciprocal: false };
        }
        const now = FieldValue.serverTimestamp();
        if (record?.status === 'pending' && record.senderUid === data.targetUid && record.recipientUid === uid) {
          tx.update(ref, { status: 'accepted', acceptedAt: FieldValue.serverTimestamp(), updatedAt: now });
          return { status: 'accepted', duplicate: false, reciprocal: true };
        }
        tx.set(ref, {
          collegeId: data.collegeId,
          participantUids: pair.participants,
          senderUid: uid,
          recipientUid: data.targetUid,
          status: 'pending',
          createdAt: now,
          updatedAt: now,
        });
        return { status: 'pending', duplicate: false, reciprocal: false };
      });
    }),

    listConnections: onCall(async (request) => {
      const { uid, data } = validate(request, ['collegeId', 'cursor']);
      if (data.cursor !== undefined && (typeof data.cursor !== 'string' || !/^[a-f0-9]{64}$/.test(data.cursor))) {
        fail('invalid-argument', 'Invalid connection page cursor.');
      }
      return db.runTransaction(async (tx) => {
        await authorizeStudent(tx, data.collegeId, uid);
        let query = db.collection(`colleges/${data.collegeId}/connections`)
          .where('participantUids', 'array-contains', uid)
          .orderBy(FieldPath.documentId())
          .limit(PAGE_SIZE);
        if (data.cursor !== undefined) query = query.startAfter(data.cursor);
        const page = await tx.get(query);
        const candidates = [];
        for (const snapshot of page.docs) {
          const record = relationshipRecord(snapshot, data.collegeId, uid);
          if (!record || !['pending', 'accepted'].includes(record.status)) continue;
          const otherUid = record.senderUid === uid ? record.recipientUid : record.senderUid;
          const [blocks, member, setup, profile] = await Promise.all([
            readPairBlocks(tx, db, data.collegeId, uid, otherUid),
            tx.get(db.doc(`colleges/${data.collegeId}/members/${otherUid}`)),
            tx.get(db.doc(`colleges/${data.collegeId}/studentOnboarding/${otherUid}`)),
            tx.get(db.doc(`colleges/${data.collegeId}/publicProfiles/${otherUid}`)),
          ]);
          const student = publicCard(profile);
          if (blocks.blocked || !approvedStudent(member) || !completedSetup(setup) || !student) continue;
          candidates.push({
            otherUid,
            status: record.status,
            direction: record.status === 'accepted' ? 'accepted' : record.senderUid === uid ? 'outgoing' : 'incoming',
            createdAt: timestamp(record.createdAt),
            updatedAt: timestamp(record.updatedAt),
            student,
          });
        }
        return {
          relationships: candidates,
          nextCursor: page.size === PAGE_SIZE ? page.docs[page.size - 1].id : null,
        };
      });
    }),

    respondConnectionRequest: onCall(async (request) => {
      const { uid, data } = validate(request, ['collegeId', 'senderUid', 'decision']);
      await authorizeRequestUid(data.senderUid);
      if (!['accept', 'decline'].includes(data.decision)) fail('invalid-argument', 'Choose accept or decline.');
      const pair = pairIdentity(data.collegeId, uid, data.senderUid);
      const ref = db.doc(`colleges/${data.collegeId}/connections/${pair.id}`);
      return db.runTransaction(async (tx) => {
        await authorizePair(tx, data.collegeId, uid, data.senderUid);
        const blocks = await readPairBlocks(tx, db, data.collegeId, uid, data.senderUid);
        const snapshot = await tx.get(ref);
        if (blocks.blocked) blockedFailure();
        const record = relationshipRecord(snapshot, data.collegeId, uid);
        if (!record) fail('not-found', 'This connection request is unavailable.');
        if (record.recipientUid !== uid || record.senderUid !== data.senderUid) fail('permission-denied', 'Only the request recipient can respond.');
        const target = data.decision === 'accept' ? 'accepted' : 'declined';
        if (record.status === target) return { status: target, duplicate: true };
        if (record.status !== 'pending') fail('failed-precondition', 'This request has already changed. Refresh before trying again.');
        tx.update(ref, {
          status: target,
          ...(target === 'accepted' ? { acceptedAt: FieldValue.serverTimestamp() } : {}),
          updatedAt: FieldValue.serverTimestamp(),
        });
        return { status: target, duplicate: false };
      });
    }),

    cancelConnectionRequest: onCall(async (request) => {
      const { uid, data } = validate(request, ['collegeId', 'recipientUid']);
      await authorizeRequestUid(data.recipientUid);
      const pair = pairIdentity(data.collegeId, uid, data.recipientUid);
      const ref = db.doc(`colleges/${data.collegeId}/connections/${pair.id}`);
      return db.runTransaction(async (tx) => {
        await authorizePair(tx, data.collegeId, uid, data.recipientUid);
        const blocks = await readPairBlocks(tx, db, data.collegeId, uid, data.recipientUid);
        const snapshot = await tx.get(ref);
        if (blocks.blocked) blockedFailure();
        const record = relationshipRecord(snapshot, data.collegeId, uid);
        if (!record) fail('not-found', 'This outgoing request is unavailable.');
        if (record.senderUid !== uid || record.recipientUid !== data.recipientUid) fail('permission-denied', 'Only the request sender can cancel.');
        if (record.status === 'cancelled') return { status: 'cancelled', duplicate: true };
        if (record.status !== 'pending') fail('failed-precondition', 'Only a pending outgoing request can be cancelled.');
        tx.update(ref, { status: 'cancelled', updatedAt: FieldValue.serverTimestamp() });
        return { status: 'cancelled', duplicate: false };
      });
    }),

    removeConnection: onCall(async (request) => {
      const { uid, data } = validate(request, ['collegeId', 'otherUid']);
      await authorizeRequestUid(data.otherUid);
      const pair = pairIdentity(data.collegeId, uid, data.otherUid);
      const ref = db.doc(`colleges/${data.collegeId}/connections/${pair.id}`);
      return db.runTransaction(async (tx) => {
        await authorizePair(tx, data.collegeId, uid, data.otherUid);
        const blocks = await readPairBlocks(tx, db, data.collegeId, uid, data.otherUid);
        const snapshot = await tx.get(ref);
        if (blocks.blocked) blockedFailure();
        const record = relationshipRecord(snapshot, data.collegeId, uid);
        if (!record) fail('not-found', 'This connection is unavailable.');
        if (!record.participantUids.includes(uid) || !record.participantUids.includes(data.otherUid)) fail('permission-denied', 'Only a connection participant can remove it.');
        if (record.status === 'removed') return { status: 'removed', duplicate: true };
        if (record.status !== 'accepted') fail('failed-precondition', 'Only an accepted connection can be removed.');
        tx.update(ref, { status: 'removed', updatedAt: FieldValue.serverTimestamp() });
        return { status: 'removed', duplicate: false };
      });
    }),
  };

  function authorizeRequestUid(value) {
    if (!validUid(value)) fail('invalid-argument', 'Choose a valid student.');
    return Promise.resolve();
  }
};
