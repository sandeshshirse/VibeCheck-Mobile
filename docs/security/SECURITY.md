# Security implementation requirements
This archive does not certify security compliance. Deny-all active rules are a safe scaffold, not a finished permission model.

- Auth UID is the only trusted identity. Client previews/role selectors do not authenticate anyone.
- Separate college-scoped roles and membership from public profiles. Presence of a users record never implies verified student status.
- Keep public profiles at `colleges/{collegeId}/publicProfiles/{uid}`. Direct Firestore access is owner-only (`get` by the signed-in UID with an approved student membership); all direct `list` queries and peer `get` requests are denied. Peer discovery must use the trusted callables, which check viewer and target membership, completed onboarding, college scope and the response field allowlist. Firestore rules cannot hide fields within a readable document, so direct peer reads cannot safely substitute for that projection. VPs receive no direct public-profile access. Keep original name/phone and future verification references in owner-only `privateUsers/{uid}` documents; never include them in public profile schemas.
- Client rules never write college membership status or roles. Google account email verification is not college email verification or membership approval.
- Prevent self-assigned roles, college changes, review results and creatorUid modification through both rules and handlers.
- Admin SDK calls bypass rules: explicitly validate every actor, object scope and transition in Functions.
- Connection pair records are callable-only; do not add participant Firestore reads or listeners. Every connection command/read must validate both participants' approved same-college student membership and completed onboarding, and project only the Discover public-card allowlist. Connection acceptance never automatically shares DNA. A separate owner action may share one answer with current accepted connections; the trusted reader rechecks both users and the current acceptedAt generation. Removal/reconnection does not restore consent. Connection-shared projections remain denied by direct Firestore rules; VPs and unrelated students receive no access.
- Test cross-college access, guessed IDs, unauthenticated access, role escalation, concurrent fourth-VP attempts and creator removal.
- Verification IDs are private uploads; limit access to owner and authorised reviewing VPs, validate file type/size and choose retention before beta. Never analytics-log names/phones/ID images.
- Enforce server-side pagination, input limits, rate limits, abuse reporting and blocking. Add App Check after integration without treating it as user authorisation.
- Deploy separate environments with least-privilege CI access, provider secret storage, rotation and audit logs. Public Firebase configuration does not replace rules.
- Define account deletion, group departure, deactivation, retention, backup and restore behaviour. Test restore access controls.
- No ID/private fields in generic campus exports; no personal-DM content in admin reports.
- Review upload malware/content handling and privacy notices appropriate to release scope before onboarding real students.
