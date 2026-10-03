# College onboarding backend

Status: local callable implementation exists; it is not deployed. Emulator tests use only `demo-vibecheck-local` and synthetic records.

## Server-owned records and operations

- `collegeDirectory/{collegeId}` is written by a trusted operator and read through `listCollegeDirectory`. Responses omit `firstCreatorUid` and other operator-only fields.
- `collegeEmailVerifications/{uid}` is a server-only proof containing the UID, verified college email, college ID, status and expiry. Google account email verification is not a substitute. No delivery/confirmation handler exists yet.
- `colleges/{collegeId}/enrollments/{uid}` is one private application per student/college. `submitEnrollment` validates legal name, phone, student number, course, trusted active college and a matching unexpired email proof. It creates both the pending application and pending membership in one Firestore transaction.
- `resubmitEnrollment` permits only the owner of a rejected application to return it to pending, updating the application and membership atomically. A repeated pending call is idempotent.
- `listPendingEnrollments` requires an approved VP membership at the exact college and returns up to 50 pending applications with only the fields needed for review. Phone is omitted.
- `reviewEnrollment` requires an approved `role: vp` membership at the same college. Cross-college roles do not authorize review. It atomically changes application and membership status and writes a redacted audit event. Repeating the same decision is idempotent; concurrent approvals converge on one approved student membership.
- Client Firestore access to directory, email proofs, enrollment records and audit events is denied. Client membership writes remain denied. Firebase Admin callable authorization is explicit because Admin SDK bypasses rules.

Application payloads contain private text fields only. This implementation accepts no image path or image bytes; ID capture/upload awaits a configured private storage design. Client-side preview approvals remain local preview state and never call these functions or pass membership guards.

## First creator / VP bootstrap

1. An authorized operator verifies the college and founder out of band. Using a trusted Admin SDK process, the operator creates the active directory record and sets `firstCreatorUid` to the founder's Firebase Auth UID. Never accept this UID from the app.
2. The operator temporarily assigns `{ "vibecheckBootstrap": true }` as an Auth custom claim to that exact UID with Admin SDK credentials held outside this repository.
3. The founder signs in and calls `bootstrapCollegeCreator({ collegeId })`. The callable checks both the temporary claim and directory UID, then transactionally creates the college record and its first membership as approved `role: vp`, `isCreator: true`.
4. The operator immediately clears the custom claim and asks the founder to refresh the Auth token or sign in again. The callable cannot run twice because the college and creator membership documents already exist.
5. Keep the operator identity-verification/audit trail in trusted operations tooling. Never put a service-account key in the mobile app, repository, EAS variables, or logs.

This operation establishes only the first creator VP. Delegated VP appointment/removal and the three-VP cap remain future server transactions; creator protection is not delegated to the client.

For local tests, test code seeds synthetic directory entries, user accounts, VP memberships and email proof records through Admin SDK with emulator environment variables asserted. No production data or sample ID document is used.

## Deployment and integration limits

`backend/functions` targets Node.js 22 and is configured in `firebase.json`, but no function has been deployed. The mobile callable wrapper connects only in explicit emulator mode and refuses development/cloud mode until a backend deployment is separately authorized. Existing mobile college selection, synthetic ID/details, pending/rejected/resubmit and authorized VP queue/review screens now use these callables. The existing session guard listens to server-issued membership; only its approved student record opens student tabs. Development mode shows an unavailable-service screen; preview mode retains its separate local flow. Firebase VP navigation exposes only connected dashboard/review screens, while other VP preview tools remain in preview mode.

The complete browser app journey passes against Auth/Firestore/Functions on `demo-vibecheck-local`, including rejection/resubmission, reload persistence, queue network failure/retry and logout/account switching. See [Windows and phone LAN demo commands](ONBOARDING_LOCAL_DEMO.md) for synthetic accounts and setup. First callable requests can spend tens of seconds starting local workers; the client permits a bounded 60 seconds and exposes Retry. This is an emulator startup allowance, not proof of cloud service performance.

Production directory governance, email verification delivery/confirmation, private ID storage, rate limiting/App Check policy, security review, and cost plan remain pending. Native Google sign-in/session persistence and phone LAN execution are not verified by the browser suite. Do not deploy rules/functions or enable billing as part of this phase.
