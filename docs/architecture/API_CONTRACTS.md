# Command contracts — planned
All privileged commands require authenticated actor, college scope, membership/permission checks, validated input, idempotency key and an atomic state transition. Never accept actor role from client payload. Responses expose a stable error code and safe retry guidance.

| Command | Preconditions / outcome |
|---|---|
| ensureProfile | Auth session exists; create profile once without granting membership |
| startCollegeEmailVerification | Allowed college domain; rate limit; short-lived challenge |
| confirmCollegeEmail | Bind verified address to UID; never a client-written flag |
| createCollegeGroup | Valid creation policy; creator assigned permanently, uniqueness transaction |
| listCollegeDirectory | Authenticated read of trusted active directory; operator bootstrap fields filtered |
| submitEnrollment | Validated private fields + server-verified college email; pending application and membership atomically; ID upload deferred |
| resubmitEnrollment | Owner-only rejected -> pending transition; application and membership atomically |
| listPendingEnrollments | Same-college approved VP; minimized pending queue, phone omitted |
| reviewEnrollment | Same-college approved VP; pending -> approved/rejected with membership and redacted audit event atomically |
| bootstrapCollegeCreator | One-time operator-designated founder plus temporary trusted claim; permanent creator VP membership |
| changeMemberStatus | Scoped permission, creator protection, soft removal and session access revocation |
| changeVP | Creator only; max three seats; eligible member; atomic roster update |
| publishBranding | Branding permission; validate asset/palette; versioned draft -> published |
| publishDNA | Category permission; validated question content and version |
| sendTribeMessage | Active membership, room access, block/ban/rate/size checks |
| createPlan / joinPlan | Scope/capacity/cancellation rules, idempotent attendance |
| sendConnectionRequest | Both distinct UIDs are approved same-college students with completed onboarding; canonical pair transaction prevents duplicates and atomically accepts simultaneous opposite requests |
| listConnections | Revalidate the approved completed student and each peer; return incoming/outgoing/accepted state plus allowlisted public card data only |
| respondConnectionRequest | Recipient only; pending -> accepted/declined; repeated same decision is idempotent; conflicting concurrent decision fails |
| cancelConnectionRequest | Sender only; pending -> cancelled; retries are idempotent |
| removeConnection | Either participant; accepted -> removed; retries are idempotent |
| blockStudent / listBlockedStudents / unblockStudent | Approved completed student; block is blocker-owned/private, atomically removes any pair relationship, and both directions are checked by connection, Discover and peer shared-answer operations. Only blocker lists/unblocks; unblock works if target is ineligible and never restores connection or DNA consent. |
| createTribe / listTribes / getTribe / joinTribe / leaveTribe / listMyTribes / archiveTribe | Approved completed student in selected college; open college-scoped lifecycle, creator atomically owner+member, server-computed eligible member count, idempotent membership actions, active owner cannot leave, owner archives and archived Tribes reject joins. Tribe metadata is allowlisted; member rosters are not returned. |
| shareDNAAnswer / readSharedDNA | Owner explicitly sets one saved answer to private, college or accepted connections; trusted transactions revoke/switch the old projection atomically. Connection reads recheck owner and reader membership/setup plus the current accepted pair generation; reconnecting requires renewed owner consent. |
| createDuel / submitAnswer | Same-college participants; immutable question version and reveal policy |
| publishAnnouncement | Permission and audience checks; enqueue notification once |
| createPoll / vote | Permission/end time/options checks; one validated ballot per user |
| sendEncryptedDM | Participant/block/device checks; ciphertext only; protocol implementation pending |
| submitReport | Authenticated rate-limited reporting; auditable review status |
| requestAccountDeletion | Reauthentication; bounded asynchronous cleanup and status |

Onboarding, Discover, DNA and the five emulator-only connection callables are implemented in `backend/functions/index.js` and tested with Auth, Firestore and Functions emulators on `demo-vibecheck-local`. Other commands remain planned. College-email delivery/confirmation is not implemented; integration tests seed trusted proof records through Admin SDK. Server SDKs bypass rules, so every handler authorizes independently. Connection records have no direct client read/write rule; callable handlers authorize each operation. See `ONBOARDING_BACKEND.md` and `CONNECTIONS.md` for transaction and transition details.
