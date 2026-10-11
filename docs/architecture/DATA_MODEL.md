# Target data model — specification, not deployed schema
Use Firebase Auth UID as identity. Keep public profile records separate from private verification records; Firestore rules cannot return just selected fields from a readable document.

| Collection/path | Contents and access |
|---|---|
| colleges/{collegeId}/publicProfiles/{uid} | Public username, avatar, bio, explicitly shared traits; direct Firestore `get` is owner-only for an approved student, and direct list/peer reads are denied. Peer cards are read through eligibility-checked Discover callables with a field allowlist. |
| usernames/{username} | Local global username reservation; backend-only, no client reads/writes |
| colleges/{collegeId}/studentOnboarding/{uid} | Local private profile/test progress and versioned intro summary; approved student owner get only, backend writes |
| privateUsers/{uid} | Original name, phone and later verification references; owner-only until a separately authorized support workflow exists |
| colleges/{collegeId} | Directory information, creatorUid, VP roster, branding |
| colleges/{collegeId}/members/{uid} | Server-controlled status/role/permissions |
| colleges/{collegeId}/enrollments/{requestId} | Owner and scoped reviewing VP; private ID object reference, status and reason |
| colleges/{collegeId}/tribes/{tribeId} | Server-only Tribe metadata: validated name/description, configured category/artwork, immutable owner UID, active/archived status and timestamps. Eligible member count is recomputed by trusted handlers from membership rows. |
| .../tribes/{tribeId}/members/{uid} | Server-only membership row with owner/member role and server timestamp. Created atomically with Tribe creation or idempotent join; deleted on leave. No current callable returns a member roster. |
| .../tribes/{tribeId}/messages/{messageId} | Author, text, timestamps, moderation state; authorised room members |
| .../tribes/{tribeId}/plans/{planId} | Plan details, attendance, cancelled state |
| colleges/{collegeId}/dnaCategories/{id} | Versioned category/tag/question definitions |
| users/{uid}/dnaResponses/{id} | Private answers; versioned test/question IDs |
| colleges/{collegeId}/connections/{pairId} | One server-only SHA-256 canonical pair record: two participant UIDs, current sender/recipient, pending/accepted/declined/cancelled/removed state and server timestamps. Reads and writes are callable-only; callable responses include only relationship metadata and allowlisted public profile fields. |
| colleges/{collegeId}/studentBlocks/{blockerUid}/targets/{blockedUid} | Private blocker-owned intent record. Only blocker and trusted backend access it. Callables atomically create/delete it and remove canonical relationships; clients have no direct access. Both directions are checked for connection, Discover and peer shared-DNA operations. |
| colleges/{collegeId}/privateDNA/{uid} | Canonical per-owner DNA answers, skips, progress, selected highlights, visibility and idempotency receipts; owner-only direct reads, trusted writes. |
| colleges/{collegeId}/sharedDNA/{uid}/answers/{questionId} | Atomic explicit per-answer projection. College audience reads require completed approved students and college scope; connections audience includes per-pair acceptedAt consent generations and is callable-only. Connection removal denies future reads, and reconnecting cannot reuse the old grant. |
| duelSessions/{sessionId} | College, participants, category/question version, state |
| .../answers/{uid} | Owner writes; opponent sees only after reveal policy |
| colleges/{collegeId}/announcements/{id} | Draft/published/archived; scoped writer and audience |
| colleges/{collegeId}/polls/{id} | Options, end time, choice mode and audience |
| .../votes/{uid} | One server-validated voting record; aggregate policy |
| colleges/{collegeId}/auditEvents/{id} | Redacted, append-only privileged mutation history |
| dmThreads/{threadId} | Participant/device routing metadata; no plaintext message body |
| .../ciphertexts/{messageId} | Protocol envelope and encrypted payload; participants only |
| users/{uid}/devices/{deviceId} | Push token and public encryption material; secret keys never here |
| reports/{reportId} | Reporter, target, reason and review state; evidence disclosure policy |
| deliveryJobs/{jobId} | Server-only retry/idempotency bookkeeping |

Storage layout: verification/{collegeId}/{uid}/{requestId}/id; avatars/{uid}; branding/{collegeId}; tribe-media/{collegeId}/{tribeId}; dm-media/{threadId} encrypted before upload. Use controlled object paths, content-type/size limits, upload validation and no permanent public ID-card URLs.

## Locally implemented onboarding subset

The Functions emulator implements a server-only trusted `collegeDirectory/{collegeId}`, server-only `collegeEmailVerifications/{uid}` proof, and one `colleges/{collegeId}/enrollments/{uid}` application per applicant/college. Pending/rejected/approved membership and enrollment transitions are transactional. Test fixtures are synthetic and seeded only into `demo-vibecheck-local`. The ID storage path above remains a future design: this onboarding implementation accepts and stores no ID image.
Indexes are defined from actual bounded queries. Use cursors and latest-message windows, server timestamps, attachment references, stable IDs and version fields. Decide retention/recovery/deletion policy explicitly before beta. Private phone/ID data never enters generic member exports.
