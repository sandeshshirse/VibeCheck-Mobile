# Command contracts — planned
All privileged commands require authenticated actor, college scope, membership/permission checks, validated input, idempotency key and an atomic state transition. Never accept actor role from client payload. Responses expose a stable error code and safe retry guidance.

| Command | Preconditions / outcome |
|---|---|
| ensureProfile | Auth session exists; create profile once without granting membership |
| startCollegeEmailVerification | Allowed college domain; rate limit; short-lived challenge |
| confirmCollegeEmail | Bind verified address to UID; never a client-written flag |
| createCollegeGroup | Valid creation policy; creator assigned permanently, uniqueness transaction |
| submitEnrollment | Owned validated ID upload + verified email; pending request |
| reviewEnrollment | Scoped VP verify permission; pending -> approved/rejected atomically |
| changeMemberStatus | Scoped permission, creator protection, soft removal and session access revocation |
| changeVP | Creator only; max three seats; eligible member; atomic roster update |
| publishBranding | Branding permission; validate asset/palette; versioned draft -> published |
| publishDNA | Category permission; validated question content and version |
| sendTribeMessage | Active membership, room access, block/ban/rate/size checks |
| createPlan / joinPlan | Scope/capacity/cancellation rules, idempotent attendance |
| respondConnectionRequest | Actual participant; valid pending state; mutual relation transaction |
| createDuel / submitAnswer | Same-college participants; immutable question version and reveal policy |
| publishAnnouncement | Permission and audience checks; enqueue notification once |
| createPoll / vote | Permission/end time/options checks; one validated ballot per user |
| sendEncryptedDM | Participant/block/device checks; ciphertext only; protocol implementation pending |
| submitReport | Authenticated rate-limited reporting; auditable review status |
| requestAccountDeletion | Reauthentication; bounded asynchronous cleanup and status |

Implement handlers incrementally with emulator and concurrent-write tests. This table does not represent implemented endpoints. Server SDKs bypass rules, so every handler must authorise independently.
