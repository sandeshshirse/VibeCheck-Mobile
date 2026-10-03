# Enrollment callables

Implemented callable handlers are exported from `backend/functions/index.js`: `submitEnrollment`, `resubmitEnrollment`, and `reviewEnrollment`. The Auth/Firestore/Functions emulator suite is `backend/functions/test/onboarding-emulator.test.mjs`. Applications are private server records, membership state is server-issued, and no ID file is uploaded in this phase. See `docs/architecture/ONBOARDING_BACKEND.md` for the bootstrap and deployment limits.
