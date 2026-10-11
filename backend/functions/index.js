const { initializeApp } = require('firebase-admin/app');
const { FieldValue, getFirestore } = require('firebase-admin/firestore');
const { HttpsError, onCall } = require('firebase-functions/v2/https');

initializeApp();
const db = getFirestore();
Object.assign(exports, require('./src/student-setup.cjs')(db));
Object.assign(exports, require('./src/dna.cjs')(db));
Object.assign(exports, require('./src/discovery.cjs')(db));
Object.assign(exports, require('./src/connections.cjs')(db));
Object.assign(exports, require('./src/blocking.cjs')(db));
Object.assign(exports, require('./src/tribes.cjs')(db));

function requireUid(request) {
  const uid = request.auth?.uid;
  if (!uid) throw new HttpsError('unauthenticated', 'Sign in before continuing.');
  return uid;
}

function requiredString(value, field, maxLength) {
  if (typeof value !== 'string') throw new HttpsError('invalid-argument', `${field} is required.`);
  const result = value.trim();
  if (!result || result.length > maxLength || result.includes('/')) {
    throw new HttpsError('invalid-argument', `${field} must be between 1 and ${maxLength} characters.`);
  }
  return result;
}

function validateApplication(data) {
  const originalName = requiredString(data.originalName, 'Legal name', 120);
  const phone = requiredString(data.phone, 'Phone number', 32).replace(/\s/g, '');
  const studentNumber = requiredString(data.studentNumber, 'Student number', 40);
  const course = requiredString(data.course, 'Course or branch', 80);
  if (!/^\+?[0-9]{10,15}$/.test(phone)) {
    throw new HttpsError('invalid-argument', 'Phone number must contain 10 to 15 digits.');
  }
  return { originalName, phone, studentNumber, course };
}

async function requireVerifiedCollegeEmail(transaction, uid, collegeId, directory) {
  const ref = db.doc(`collegeEmailVerifications/${uid}`);
  const snapshot = await transaction.get(ref);
  if (!snapshot.exists) {
    throw new HttpsError('failed-precondition', 'Verify an email issued by this college before applying.');
  }
  const proof = snapshot.data();
  const verifiedEmail = typeof proof.email === 'string' ? proof.email.toLowerCase() : '';
  const domain = verifiedEmail.split('@')[1] || '';
  if (
    proof.uid !== uid || proof.collegeId !== collegeId || proof.status !== 'verified' ||
    !proof.expiresAt || typeof proof.expiresAt.toMillis !== 'function' ||
    proof.expiresAt.toMillis() <= Date.now() || domain !== directory.emailDomain
  ) {
    throw new HttpsError('failed-precondition', 'The college email verification is missing, expired, or does not match this college.');
  }
  return verifiedEmail;
}

function applicationResponse(snapshot, duplicate = false) {
  return {
    applicationId: snapshot.id,
    collegeId: snapshot.get('collegeId'),
    status: snapshot.get('status'),
    submittedAt: snapshot.get('submittedAt')?.toDate?.().toISOString?.() ?? null,
    duplicate,
  };
}

exports.listCollegeDirectory = onCall(async (request) => {
  requireUid(request);
  const snapshot = await db.collection('collegeDirectory').where('active', '==', true).get();
  return {
    colleges: snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        name: data.name,
        label: data.label,
        city: data.city,
        emailDomain: data.emailDomain,
      };
    }),
  };
});

exports.submitEnrollment = onCall(async (request) => {
  const uid = requireUid(request);
  const collegeId = requiredString(request.data?.collegeId, 'College', 80);
  const fields = validateApplication(request.data || {});
  const directoryRef = db.doc(`collegeDirectory/${collegeId}`);
  const applicationRef = db.doc(`colleges/${collegeId}/enrollments/${uid}`);
  const memberRef = db.doc(`colleges/${collegeId}/members/${uid}`);
  const submittedAt = FieldValue.serverTimestamp();

  return db.runTransaction(async (transaction) => {
    const [directorySnapshot, applicationSnapshot, memberSnapshot] = await Promise.all([
      transaction.get(directoryRef), transaction.get(applicationRef), transaction.get(memberRef),
    ]);
    if (!directorySnapshot.exists || directorySnapshot.get('active') !== true) {
      throw new HttpsError('not-found', 'This college is not available for applications.');
    }
    if (applicationSnapshot.exists) {
      const status = applicationSnapshot.get('status');
      if (status === 'pending') return applicationResponse(applicationSnapshot, true);
      if (status === 'rejected') {
        throw new HttpsError('failed-precondition', 'This application was rejected. Use resubmitEnrollment to send an updated application.');
      }
      throw new HttpsError('already-exists', 'An application has already completed review.');
    }
    if (memberSnapshot.exists) {
      if (memberSnapshot.get('status') === 'approved') {
        throw new HttpsError('already-exists', 'You already have an approved membership for this college.');
      }
      throw new HttpsError('failed-precondition', 'A membership record already exists. Contact support before starting another application.');
    }
    const verifiedEmail = await requireVerifiedCollegeEmail(transaction, uid, collegeId, directorySnapshot.data());
    transaction.create(applicationRef, {
      uid,
      collegeId,
      ...fields,
      verifiedCollegeEmail: verifiedEmail,
      status: 'pending',
      submittedAt,
      updatedAt: submittedAt,
      reviewReason: null,
      reviewedBy: null,
    });
    transaction.set(memberRef, {
      collegeId,
      uid,
      status: 'pending',
      role: 'student',
      updatedAt: submittedAt,
    });
    return { applicationId: uid, collegeId, status: 'pending', submittedAt: null, duplicate: false };
  });
});

exports.resubmitEnrollment = onCall(async (request) => {
  const uid = requireUid(request);
  const collegeId = requiredString(request.data?.collegeId, 'College', 80);
  const fields = validateApplication(request.data || {});
  const directoryRef = db.doc(`collegeDirectory/${collegeId}`);
  const applicationRef = db.doc(`colleges/${collegeId}/enrollments/${uid}`);
  const memberRef = db.doc(`colleges/${collegeId}/members/${uid}`);
  const submittedAt = FieldValue.serverTimestamp();

  return db.runTransaction(async (transaction) => {
    const [directorySnapshot, applicationSnapshot, memberSnapshot] = await Promise.all([
      transaction.get(directoryRef), transaction.get(applicationRef), transaction.get(memberRef),
    ]);
    if (!directorySnapshot.exists || directorySnapshot.get('active') !== true) throw new HttpsError('not-found', 'This college is not available for applications.');
    if (applicationSnapshot.exists && applicationSnapshot.get('status') === 'pending' && memberSnapshot.exists && memberSnapshot.get('status') === 'pending') {
      return applicationResponse(applicationSnapshot, true);
    }
    if (!applicationSnapshot.exists || !memberSnapshot.exists || applicationSnapshot.get('status') !== 'rejected' || memberSnapshot.get('status') !== 'rejected') {
      throw new HttpsError('failed-precondition', 'Only a rejected application can be resubmitted.');
    }
    const verifiedEmail = await requireVerifiedCollegeEmail(transaction, uid, collegeId, directorySnapshot.data());
    transaction.update(applicationRef, {
      ...fields,
      verifiedCollegeEmail: verifiedEmail,
      status: 'pending',
      submittedAt,
      updatedAt: submittedAt,
      reviewReason: null,
      reviewedBy: null,
    });
    transaction.set(memberRef, {
      collegeId,
      uid,
      status: 'pending',
      role: 'student',
      updatedAt: submittedAt,
    });
    return { applicationId: uid, collegeId, status: 'pending', submittedAt: null, duplicate: false };
  });
});

exports.listPendingEnrollments = onCall(async (request) => {
  const reviewerUid = requireUid(request);
  const collegeId = requiredString(request.data?.collegeId, 'College', 80);
  const reviewer = await db.doc(`colleges/${collegeId}/members/${reviewerUid}`).get();
  if (!reviewer.exists || reviewer.get('status') !== 'approved' || reviewer.get('role') !== 'vp') {
    throw new HttpsError('permission-denied', 'Only an approved VP of this college can view its pending applications.');
  }
  const snapshot = await db.collection(`colleges/${collegeId}/enrollments`)
    .where('status', '==', 'pending')
    .limit(50)
    .get();
  return {
    applications: snapshot.docs.map((application) => ({
      applicationId: application.id,
      collegeId,
      uid: application.get('uid'),
      originalName: application.get('originalName'),
      studentNumber: application.get('studentNumber'),
      course: application.get('course'),
      verifiedCollegeEmail: application.get('verifiedCollegeEmail'),
      status: 'pending',
      submittedAt: application.get('submittedAt')?.toDate?.().toISOString?.() ?? null,
    })),
  };
});

exports.reviewEnrollment = onCall(async (request) => {
  const reviewerUid = requireUid(request);
  const collegeId = requiredString(request.data?.collegeId, 'College', 80);
  const applicantUid = requiredString(request.data?.applicantUid, 'Applicant', 128);
  const decision = request.data?.decision;
  if (!['approve', 'reject'].includes(decision)) throw new HttpsError('invalid-argument', 'Choose approve or reject.');
  const reason = decision === 'reject' ? requiredString(request.data?.reason, 'Rejection reason', 500) : null;
  const reviewerRef = db.doc(`colleges/${collegeId}/members/${reviewerUid}`);
  const applicationRef = db.doc(`colleges/${collegeId}/enrollments/${applicantUid}`);
  const memberRef = db.doc(`colleges/${collegeId}/members/${applicantUid}`);
  const eventRef = db.collection(`colleges/${collegeId}/auditEvents`).doc();
  const reviewedAt = FieldValue.serverTimestamp();

  return db.runTransaction(async (transaction) => {
    const [reviewerSnapshot, applicationSnapshot, memberSnapshot] = await Promise.all([
      transaction.get(reviewerRef), transaction.get(applicationRef), transaction.get(memberRef),
    ]);
    if (!reviewerSnapshot.exists || reviewerSnapshot.get('status') !== 'approved' || reviewerSnapshot.get('role') !== 'vp') {
      throw new HttpsError('permission-denied', 'Only an approved VP of this college can review applications.');
    }
    if (!applicationSnapshot.exists || applicationSnapshot.get('collegeId') !== collegeId || applicationSnapshot.get('uid') !== applicantUid) {
      throw new HttpsError('not-found', 'This college application was not found.');
    }
    const currentStatus = applicationSnapshot.get('status');
    if (currentStatus === 'approved' && decision === 'approve' && memberSnapshot.exists && memberSnapshot.get('status') === 'approved' && memberSnapshot.get('role') === 'student') {
      return { applicationId: applicantUid, collegeId, status: 'approved', duplicate: true };
    }
    if (currentStatus === 'rejected' && decision === 'reject' && memberSnapshot.exists && memberSnapshot.get('status') === 'rejected') {
      return { applicationId: applicantUid, collegeId, status: 'rejected', duplicate: true };
    }
    if (currentStatus !== 'pending') throw new HttpsError('failed-precondition', 'Only a pending application can be reviewed. Resubmission is required before another decision.');
    if (memberSnapshot.exists && (memberSnapshot.get('isCreator') === true || memberSnapshot.get('role') === 'vp' || memberSnapshot.get('role') === 'admin')) {
      throw new HttpsError('failed-precondition', 'An existing creator or VP membership cannot be changed by enrollment review.');
    }
    const nextStatus = decision === 'approve' ? 'approved' : 'rejected';
    transaction.update(applicationRef, {
      status: nextStatus,
      reviewReason: reason,
      reviewedBy: reviewerUid,
      reviewedAt,
      updatedAt: reviewedAt,
    });
    transaction.set(memberRef, {
      collegeId,
      uid: applicantUid,
      status: nextStatus,
      role: 'student',
      ...(reason ? { reviewReason: reason } : {}),
      updatedAt: reviewedAt,
    });
    transaction.create(eventRef, {
      type: `enrollment.${nextStatus}`,
      applicationId: applicantUid,
      actorUid: reviewerUid,
      targetUid: applicantUid,
      createdAt: reviewedAt,
    });
    return { applicationId: applicantUid, collegeId, status: nextStatus, duplicate: false };
  });
});

exports.bootstrapCollegeCreator = onCall(async (request) => {
  const uid = requireUid(request);
  if (request.auth?.token?.vibecheckBootstrap !== true) throw new HttpsError('permission-denied', 'This account is not authorized for college bootstrap.');
  const collegeId = requiredString(request.data?.collegeId, 'College', 80);
  const directoryRef = db.doc(`collegeDirectory/${collegeId}`);
  const collegeRef = db.doc(`colleges/${collegeId}`);
  const memberRef = db.doc(`colleges/${collegeId}/members/${uid}`);
  return db.runTransaction(async (transaction) => {
    const [directorySnapshot, collegeSnapshot, memberSnapshot] = await Promise.all([
      transaction.get(directoryRef), transaction.get(collegeRef), transaction.get(memberRef),
    ]);
    if (!directorySnapshot.exists || directorySnapshot.get('active') !== true) throw new HttpsError('not-found', 'This college is not available for bootstrap.');
    if (directorySnapshot.get('firstCreatorUid') !== uid) throw new HttpsError('permission-denied', 'This account is not the designated first creator.');
    if (collegeSnapshot.exists || memberSnapshot.exists) throw new HttpsError('already-exists', 'A creator has already been assigned to this college.');
    transaction.create(collegeRef, {
      collegeId,
      creatorUid: uid,
      vpRoster: [uid],
      createdAt: FieldValue.serverTimestamp(),
    });
    transaction.create(memberRef, {
      collegeId,
      uid,
      status: 'approved',
      role: 'vp',
      isCreator: true,
      permissions: ['reviewEnrollment', 'manageVPs'],
      updatedAt: FieldValue.serverTimestamp(),
    });
    return { collegeId, creatorUid: uid, status: 'approved', role: 'vp' };
  });
});
