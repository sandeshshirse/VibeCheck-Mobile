const { createHash } = require('node:crypto');
const { FieldPath, FieldValue } = require('firebase-admin/firestore');
const { onCall, HttpsError } = require('firebase-functions/v2/https');

const PAGE_SIZE = 20;
const CATEGORIES = new Set(['travel', 'movies', 'study', 'gossip', 'coding', 'sports']);
const ID_PATTERN = /^t_[a-f0-9]{64}$/;

function fail(code, message) { throw new HttpsError(code, message); }
function validUid(value) { return typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value); }
function approved(member) { return member.exists && member.get('status') === 'approved' && member.get('role') === 'student'; }
function complete(setup) { return setup.exists && setup.get('profileComplete') === true && setup.get('introComplete') === true; }
function iso(value) { return value?.toDate?.().toISOString?.() ?? null; }

module.exports = function tribeHandlers(db) {
  function validate(request, fields) {
    if (process.env.GCLOUD_PROJECT !== 'demo-vibecheck-local' || !process.env.FIRESTORE_EMULATOR_HOST)
      fail('failed-precondition', 'College Tribes are available only in the local demo.');
    const uid = request.auth?.uid;
    if (!uid) fail('unauthenticated', 'Sign in before browsing Tribes.');
    const data = request.data;
    if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).some((key) => !fields.includes(key)))
      fail('invalid-argument', 'Invalid Tribe request.');
    if (typeof data.collegeId !== 'string' || !/^[a-z0-9-]{2,64}$/.test(data.collegeId))
      fail('invalid-argument', 'Choose a valid college.');
    return { uid, data };
  }

  function tribeRef(collegeId, id) {
    if (typeof id !== 'string' || !ID_PATTERN.test(id)) fail('invalid-argument', 'Invalid Tribe link.');
    return db.doc(`colleges/${collegeId}/tribes/${id}`);
  }

  async function authorize(tx, collegeId, uid) {
    const [member, setup] = await Promise.all([
      tx.get(db.doc(`colleges/${collegeId}/members/${uid}`)),
      tx.get(db.doc(`colleges/${collegeId}/studentOnboarding/${uid}`)),
    ]);
    if (!approved(member) || !complete(setup)) fail('permission-denied', 'Approved student access with completed onboarding is required.');
  }

  function tribeData(snap, uid, member, memberCount = snap.get('memberCount')) {
    const category = snap.get('category');
    const name = snap.get('name');
    const description = snap.get('description');
    const ownerUid = snap.get('ownerUid');
    const status = snap.get('status');
    const artwork = snap.get('artwork');
    if (!snap.exists || !CATEGORIES.has(category) || typeof name !== 'string' || typeof description !== 'string' ||
        !validUid(ownerUid) || !['active', 'archived'].includes(status) || artwork !== category ||
        !Number.isInteger(memberCount) || memberCount < 0) {
      fail('failed-precondition', 'This Tribe could not be validated. Refresh and retry.');
    }
    return {
      id: snap.id, name, description, category, artwork, status,
      memberCount,
      isMember: Boolean(member?.exists),
      isOwner: ownerUid === uid,
      createdAt: iso(snap.get('createdAt')),
      updatedAt: iso(snap.get('updatedAt')),
    };
  }

  // Recompute count from server-owned memberships and the current trusted
  // student/setup state. Stale rows are removed so revoked users cannot inflate
  // counts or inherit access if membership is later reissued.
  async function countEligibleMembers(tx, collegeId, tribeId) {
    const rows = await tx.get(db.collection(`colleges/${collegeId}/tribes/${tribeId}/members`));
    const checks = await Promise.all(rows.docs.map(async (row) => {
      const [member, setup] = await Promise.all([
        tx.get(db.doc(`colleges/${collegeId}/members/${row.id}`)),
        tx.get(db.doc(`colleges/${collegeId}/studentOnboarding/${row.id}`)),
      ]);
      return { row, eligible: approved(member) && complete(setup) };
    }));
    let count = 0;
    for (const check of checks) {
      if (check.eligible) count += 1;
      else tx.delete(check.row.ref);
    }
    return count;
  }

  async function refreshCount(tx, collegeId, snap) {
    const count = await countEligibleMembers(tx, collegeId, snap.id);
    if (snap.get('memberCount') !== count) tx.update(snap.ref, { memberCount: count, updatedAt: FieldValue.serverTimestamp() });
    return count;
  }

  async function oneTribe(collegeId, uid, id) {
    const ref = tribeRef(collegeId, id);
    return db.runTransaction(async (tx) => {
      await authorize(tx, collegeId, uid);
      const snap = await tx.get(ref);
      if (!snap.exists) fail('not-found', 'This Tribe is unavailable.');
      const membership = await tx.get(ref.collection('members').doc(uid));
      if (snap.get('status') !== 'active' && !membership.exists && snap.get('ownerUid') !== uid)
        fail('not-found', 'This Tribe is unavailable.');
      const count = await refreshCount(tx, collegeId, snap);
      return tribeData(snap, uid, membership, count);
    });
  }

  function boundedText(value, field, max) {
    if (typeof value !== 'string') fail('invalid-argument', `${field} is required.`);
    const text = value.trim();
    if (!text || text.length > max || /[\u0000-\u001f\u007f]/.test(text)) fail('invalid-argument', `${field} must be 1–${max} characters.`);
    return text;
  }

  return {
    createTribe: onCall(async (request) => {
      const { uid, data } = validate(request, ['collegeId', 'name', 'description', 'category', 'artwork', 'idempotencyKey']);
      const name = boundedText(data.name, 'Name', 48);
      const description = boundedText(data.description, 'Description', 240);
      if (typeof data.category !== 'string' || !CATEGORIES.has(data.category) || data.artwork !== data.category)
        fail('invalid-argument', 'Choose an existing category and its matching preset artwork.');
      if (typeof data.idempotencyKey !== 'string' || !/^[A-Za-z0-9_-]{16,64}$/.test(data.idempotencyKey))
        fail('invalid-argument', 'A valid create retry key is required.');
      const keyHash = createHash('sha256').update(`${uid}\0${data.idempotencyKey}`).digest('hex');
      const id = `t_${keyHash}`;
      const ref = db.doc(`colleges/${data.collegeId}/tribes/${id}`);
      const memberRef = ref.collection('members').doc(uid);
      return db.runTransaction(async (tx) => {
        await authorize(tx, data.collegeId, uid);
        const existing = await tx.get(ref);
        if (existing.exists) {
          if (existing.get('ownerUid') !== uid || existing.get('createKeyHash') !== keyHash ||
              existing.get('name') !== name || existing.get('description') !== description || existing.get('category') !== data.category)
            fail('already-exists', 'This create key was already used with different Tribe details.');
          const membership = await tx.get(memberRef);
          const count = await refreshCount(tx, data.collegeId, existing);
          return { tribe: tribeData(existing, uid, membership, count), duplicate: true };
        }
        const now = FieldValue.serverTimestamp();
        tx.create(ref, {
          collegeId: data.collegeId, name, description, category: data.category, artwork: data.artwork,
          ownerUid: uid, status: 'active', memberCount: 1, createKeyHash: keyHash,
          createdAt: now, updatedAt: now,
        });
        tx.create(memberRef, { uid, role: 'owner', joinedAt: now });
        return {
          tribe: { id, name, description, category: data.category, artwork: data.artwork, status: 'active', memberCount: 1, isMember: true, isOwner: true, createdAt: null, updatedAt: null },
          duplicate: false,
        };
      });
    }),

    listTribes: onCall(async (request) => {
      const { uid, data } = validate(request, ['collegeId', 'cursor']);
      if (data.cursor !== undefined && (typeof data.cursor !== 'string' || !ID_PATTERN.test(data.cursor))) fail('invalid-argument', 'Invalid Tribe page cursor.');
      await db.runTransaction((tx) => authorize(tx, data.collegeId, uid));
      let query = db.collection(`colleges/${data.collegeId}/tribes`).where('status', '==', 'active').orderBy(FieldPath.documentId()).limit(PAGE_SIZE);
      if (data.cursor) query = query.startAfter(data.cursor);
      const page = await query.get();
      const tribes = [];
      for (const candidate of page.docs) {
        try {
          const tribe = await oneTribe(data.collegeId, uid, candidate.id);
          if (tribe.status === 'active') tribes.push(tribe);
        }
        catch (error) { if (error.code !== 'functions/not-found' && error.code !== 'not-found') throw error; }
      }
      return { tribes, nextCursor: page.size === PAGE_SIZE ? page.docs[page.size - 1].id : null };
    }),

    getTribe: onCall(async (request) => {
      const { uid, data } = validate(request, ['collegeId', 'tribeId']);
      return { tribe: await oneTribe(data.collegeId, uid, data.tribeId) };
    }),

    joinTribe: onCall(async (request) => {
      const { uid, data } = validate(request, ['collegeId', 'tribeId']);
      const ref = tribeRef(data.collegeId, data.tribeId);
      const memberRef = ref.collection('members').doc(uid);
      return db.runTransaction(async (tx) => {
        await authorize(tx, data.collegeId, uid);
        const [tribe, membership] = await Promise.all([tx.get(ref), tx.get(memberRef)]);
        if (!tribe.exists || tribe.get('status') !== 'active') fail('not-found', 'This Tribe is unavailable for joining.');
        const currentCount = await countEligibleMembers(tx, data.collegeId, data.tribeId);
        const nextCount = membership.exists ? currentCount : currentCount + 1;
        const now = FieldValue.serverTimestamp();
        if (!membership.exists) tx.create(memberRef, { uid, role: 'member', joinedAt: now });
        tx.update(ref, { memberCount: nextCount, updatedAt: now });
        return { joined: true, duplicate: membership.exists, memberCount: nextCount };
      });
    }),

    leaveTribe: onCall(async (request) => {
      const { uid, data } = validate(request, ['collegeId', 'tribeId']);
      const ref = tribeRef(data.collegeId, data.tribeId);
      const memberRef = ref.collection('members').doc(uid);
      return db.runTransaction(async (tx) => {
        await authorize(tx, data.collegeId, uid);
        const [tribe, membership] = await Promise.all([tx.get(ref), tx.get(memberRef)]);
        if (!tribe.exists) fail('not-found', 'This Tribe is unavailable.');
        if (tribe.get('ownerUid') === uid && tribe.get('status') === 'active') fail('failed-precondition', 'The owner cannot leave an active Tribe. Archive it first.');
        const count = await countEligibleMembers(tx, data.collegeId, data.tribeId);
        const nextCount = membership.exists ? Math.max(0, count - 1) : count;
        if (membership.exists) tx.delete(memberRef);
        tx.update(ref, { memberCount: nextCount, updatedAt: FieldValue.serverTimestamp() });
        return { left: true, duplicate: !membership.exists, memberCount: nextCount };
      });
    }),

    listMyTribes: onCall(async (request) => {
      const { uid, data } = validate(request, ['collegeId', 'cursor']);
      if (data.cursor !== undefined && (typeof data.cursor !== 'string' || !ID_PATTERN.test(data.cursor))) fail('invalid-argument', 'Invalid joined-Tribe page cursor.');
      await db.runTransaction((tx) => authorize(tx, data.collegeId, uid));
      let query = db.collection(`colleges/${data.collegeId}/tribes`).orderBy(FieldPath.documentId()).limit(PAGE_SIZE);
      if (data.cursor) query = query.startAfter(data.cursor);
      const page = await query.get();
      const tribes = [];
      for (const candidate of page.docs) {
        const result = await oneTribe(data.collegeId, uid, candidate.id).catch((error) => {
          if (error.code === 'functions/not-found' || error.code === 'not-found') return null;
          throw error;
        });
        if (result?.isMember) tribes.push(result);
      }
      return { tribes, nextCursor: page.size === PAGE_SIZE ? page.docs[page.size - 1].id : null };
    }),

    archiveTribe: onCall(async (request) => {
      const { uid, data } = validate(request, ['collegeId', 'tribeId']);
      const ref = tribeRef(data.collegeId, data.tribeId);
      return db.runTransaction(async (tx) => {
        await authorize(tx, data.collegeId, uid);
        const tribe = await tx.get(ref);
        if (!tribe.exists) fail('not-found', 'This Tribe is unavailable.');
        if (tribe.get('ownerUid') !== uid) fail('permission-denied', 'Only this Tribe owner can archive it.');
        if (tribe.get('status') === 'archived') return { archived: true, duplicate: true };
        if (tribe.get('status') !== 'active') fail('failed-precondition', 'This Tribe cannot be archived.');
        tx.update(ref, { status: 'archived', updatedAt: FieldValue.serverTimestamp() });
        return { archived: true, duplicate: false };
      });
    }),
  };
};

module.exports.PAGE_SIZE = PAGE_SIZE;
