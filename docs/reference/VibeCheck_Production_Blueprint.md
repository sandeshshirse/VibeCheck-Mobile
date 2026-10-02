# VibeCheck Production Blueprint and Launch Checklist

[Open the Notion page](https://app.notion.com/p/3dbc16223630813b9903fcb12ac0d9b7)

## 1 Product direction and decisions

This is the proposed production blueprint for VibeCheck, prepared on 14 September 2026 from the supplied project documents, accessible Notion pages, and current official service documentation. It is a planning deliverable. The new application has not been built, penetration-tested, or published.

VibeCheck helps verified students find friends through shared interests, everyday preferences and playful interaction. Its strongest loop is: build a small Vibe DNA → discover someone for understandable reasons → mutually connect → play a short compatibility round → start a real conversation. Success means useful friendships, not time spent scrolling.

The founder's current request takes priority over older prototype plans: downloadable Android and iOS applications, distinctive motion, privacy, ongoing updates, and an initial infrastructure budget of zero. The proposed first release serves one college, while the database includes college boundaries from the start.

**Recommended decisions for the rebuild**
- React Native, Expo and TypeScript for the mobile application; React Navigation to preserve the documented navigation approach. Select and pin a currently supported, mutually compatible SDK and dependency set during the native build spike. Do not blindly reuse SDK 51 version pins.
- Supabase Auth, PostgreSQL, private Storage, Realtime and limited Edge Functions as the proposed backend. This is a deliberate change from the Firebase documents, justified by relational permissions and the zero-billing pilot constraint.
- A modular backend in one project. Separate features and authorization boundaries, without introducing multiple services to operate.
- Private one-to-one text messages and private friend-round answers require end-to-end encryption before release. Shared matching traits are processed by the server with consent and are not end-to-end encrypted.
- Recommended pilot audience: verified students aged 18 and above. This changes the older PRD's 17–19 persona and remains a product decision to confirm before enrollment is implemented. Including minors requires a separate age, consent and safeguarding design.
- Android testing first, with iOS build feasibility tested early. App Store launch follows account, device testing, security and review readiness.
- Keep live campus-wide chat, public leaderboards, cross-college discovery, media messaging and monetization outside the initial launch boundary. These are explicit scope proposals, not deleted requirements.

**Promises we will not make**
No system is unbreachable or permanently bug-free. End-to-end encryption does not prevent screenshots, compromised phones, abusive recipients or all metadata collection. Four thousand registrations do not prove that four thousand daily active or simultaneous users fit a free service. We will provide measured release evidence and disclose limitations.

## 2 What the existing sources actually establish

**Reviewed source inventory**
- Seven supplied Word documents: Master Project Context, PRD, TRD, UIUX, App Flow, Backend Schema and Implementation Plan. Their text and tables were reviewed; embedded screen images were not visually audited.
- Nine supplied support files: README, TODO, TypeScript configuration, Firebase blueprint and applet configuration, Firestore and Storage rules, environment example and ignore file.
- Notion: the root, Summary, improvments, prompt, App Flow and nested User Flow, plus the textual Firebase and Cloudinary setup notes.
- The root also references VibeCheck_Product_Documentation_v2.docx. Its binary contents were not available through the returned attachment reference; it was not reviewed. The Keys page and credential screenshots are not required for this planning task.

**Evidence limits**
The actual application source tree, package.json, lockfile, App.tsx and screen implementations were not supplied in these attachments. No app build or runtime test was possible. Statements in older documents that features are “complete” are historical claims, not verified implementation evidence.

| Finding | Evidence | Consequence for the rebuild |
| --- | --- | --- |
| Several prototypes are mixed together | Expo SDK 51 in Word documents; Vite in README/config; static HTML in TODO; TanStack/Lovable in Notion prompt | Obtain the ZIP, identify the canonical app, preserve useful assets and testable logic |
| Completion claims conflict | “UI complete” alongside six placeholders; Summary says auth built while Master says unwired | Create a screen-by-screen evidence inventory before assigning completion status |
| Quiz length differs | Five, five–six, ten and twelve questions across sources | Proposed v1: ten short onboarding questions, then optional category packs |
| Theme tokens differ | Indigo and background colors differ between Master and UIUX | Adopt one token set before screen implementation |
| Firebase projects differ | Notion references vibecheck-222; uploaded config references another project and a named Firestore database | Confirm project ownership and intended environment before any connection or migration |
| Identity documents are exposed by supplied Storage rules | Catch-all allows all authenticated reads and writes | Block real uploads until replacement policy tests pass |
| Verification can be bypassed in supplied Firestore rules | Owner can create own users document; isVerified checks document existence | Verification and role assignment must be server-owned |
| Profile records mix private and discoverable data | Schema combines email, real name, answers and push tokens; users reads allow any signed-in account | Separate records by sensitivity and access purpose |
| Group messages lack adequate scope checks | Supplied rules read any group for signed-in users and create messages for isVerified users | Require current membership, correct sender and allowed fields |
| Source protection is incomplete | Ignore file does not explicitly ignore .env; environment example names a Gemini key | Secret scanning; client/public config distinguished from server secrets |
| Cloudinary secret appears in documentation | Cloudinary setup page contains a value labelled API Secret | Rotate through the owner account, review use and replace with a secret-manager reference |
| Older schema rules and operations conflict | Owner-only profile updates versus VP batch approval; DM create depends on an existing resource | Test every transaction against real authorization policies |

These are source-level findings. We have not inspected currently deployed Firebase rules, read user data, rotated keys or changed cloud resources. A Firebase web API key is configuration, not equivalent to a Cloudinary API secret. It is authorization policy and server-secret protection that must enforce access.

Older instructions to add security only after all features are finished are superseded by this plan: permissions and negative tests are part of the first vertical slice.

## 3 First release and user journey

**Proposed complete v1 boundary**
1. Authentication, college verification, profile creation and account recovery.
2. Ten-question Vibe Test, explainable Vibe DNA, optional interest categories and user-controlled sharing.
3. Within-college discovery, “why this match” explanations, limited connection requests and mutual acceptance.
4. One-to-one encrypted text chat between accepted connections.
5. Friend compatibility rounds with invitations, simultaneous answer locking, reveal, reconnect and rematch.
6. Privacy settings, notification preferences, reduced motion, data export, account deletion, report and block.
7. A small operations panel for verification, reports, suspension, appeals and feature switches.
8. Monitoring, backups, release tests and signed installable builds.

**Proposed onboarding**
Welcome and plain-language privacy explanation → sign in → age eligibility and college verification → choose handle and avatar → short Vibe Test → inspect/edit shared DNA → first real suggestions → optionally send a request. Users can explore the quiz privately while verification is pending, but cannot discover members, send invitations or open college content until approved.

Do not make every student wait for an individual committee VP before accessing the whole verified campus. Separate college verification from optional committee membership. This reduces onboarding friction and prevents a committee rejection from disabling a student's entire account.

Returning users resume their real server-authorized state: unauthenticated, verification pending, onboarding incomplete, active, suspended, deactivated or deletion pending. Deep links and push taps repeat authorization checks. A client preview button never grants access.

**Success measures to learn from the pilot**
- Onboarding completion, question-level dropout and time to first relevant suggestion.
- Percentage of activated students who form one mutually accepted connection.
- Percentage of accepted pairs that complete a round or exchange reciprocal messages within seven days.
- Day-seven return rate, voluntary “was this useful?” feedback, report/block rate and moderator response time.
- Reliability and cost per active student.

These are evaluation measures. Baseline targets come from the first 50–100 real testers, not invented claims about scientific accuracy or fake activity counters.

## 4 Vibe DNA and the matching engine

**What DNA represents**
A versioned profile of self-declared preferences, not biological DNA, a diagnosis, an IQ measure or a scientifically validated personality test. Separate relatively stable preferences from temporary moods. A daily mood can affect a suggested activity but does not silently rewrite someone’s personality.

Proposed initial dimensions: social energy, preferred group size, planning style, sleep/activity rhythm, conversation style, collaboration style and interests. Humor questions must avoid rewarding cruelty or using protected traits. Sensitive topics such as religion, caste, sexual orientation, health and precise location are excluded from the initial question bank.

**Question design**
Each question has an ID, version, category, answer format, bounded mapping, skip rule and publication state. Ten prompts take roughly two minutes as a design target; test actual completion time. No answer is morally “better.” Provide “depends” or “prefer not to answer” where needed. Optional Personality Lab packs add detail later.

| Example prompt | Answer choices or interaction | What it contributes |
| --- | --- | --- |
| A free hour between lectures: what sounds good? | Solo reset; one friend; small group; meet new people | Social energy and group preference |
| A plan for tomorrow lands in the group chat | Need details; rough plan; decide tomorrow; spontaneous yes | Planning preference |
| When are you most up for a conversation? | Morning; afternoon; evening; varies | Activity-window preference |
| Your friend shares a problem | Listen first; ask what they need; brainstorm; distract if wanted | Support style without ranking empathy |
| Pick three things you actually enjoy | Curated interests with a search option | Interest overlap |
| A group project begins | Organize; build; research; present; depends | Collaboration preference |
| What conversation gets you talking? | Films/music; games; ideas; everyday stories; mixed | Conversation interests |
| How do you prefer to make a new friend? | Text first; activity first; mutual introduction; small group | Connection comfort |
| Your usual social battery after college | Low; medium; high; varies | Energy pattern |
| What are you hoping to find here? | Study buddy; hobby friend; event companion; everyday friends | Explicit friendship intent |

These are draft prompts, not a validated questionnaire. Test wording with students who differ in language, confidence and social habits.

**Data flow**
The device keeps a private editable draft. On save, the student previews which traits will be used for matching. Only consented matching features are sent to the server; raw question answers remain on the device by default. The server validates ranges, category counts and schema version, derives normalized features and stores them in a private matching table. Profile display visibility is a separate setting. Self-reported inputs are not proof of personality.

**Transparent baseline**
Keep simple, category-balanced similarity before considering ML. For overlapping numerical dimensions, similarity is 1 minus the absolute difference between normalized values. For interest sets, use Jaccard overlap on deduplicated tag IDs. For multi-category interests, average per-category overlaps so adding many music tags does not overwhelm all other categories.

Proposed weights:
- 45% everyday preference similarity.
- 35% category-balanced interest overlap.
- 20% shared friendship intent.

These weights are hypotheses to validate, not established psychology. Ignore unavailable components and normalize the remaining weights. Missing is not a disagreement; two empty sets are unknown, not a perfect match. Use an explicit coverage indicator. Suppress the numeric score when fewer than four comparable dimensions and one other component are available.

Example with full coverage: preference similarity 0.80, interests 0.60 and intent 1.00 produce 0.45×0.80 + 0.35×0.60 + 0.20×1.00 = 0.77. Display “77/100 vibe overlap” and the actual shared reasons. This is not a 77% chance of becoming friends. For low coverage show “Early signal—add more interests” instead of an authoritative percentage.

**Candidate eligibility comes before scoring**
Only active, verified, discoverable users in the allowed college and age cohort are eligible. Exclude self, blocks in either direction, suspended/deleted profiles, incompatible visibility settings and recent declined pairs during a cooldown. Recheck eligibility when serving cached results and when sending a request.

**Ranking and performance**
- Return up to 20 small profile summaries with cursor pagination. Never send the whole private student table to a phone.
- At 4,000 users, start with indexed within-college SQL and benchmark; no vector database or paid LLM is required.
- Compute bounded candidate batches, cache the top suggestions for up to 24 hours and version by both profiles’ feature versions.
- Invalidate after meaningful DNA edits. Apply block/suspension filters on every read even if the score cache is stale.
- Use a small exploration allowance, proposed 20% of suggestions, to avoid showing only the same popular users. Keep the overlap score separate from ranking.
- Measure reciprocal connection outcomes and explicit usefulness ratings. Do not inspect private chat to score people.
- Log model version, coverage and reason codes. Keep fixtures for empty profiles, duplicates, missing categories, extremes, profile updates and deterministic tie handling.

**Future learning**
After consented pilot feedback exists, compare new weights against this baseline using held-out outcomes. Avoid training on unconsented private answers, private chat or public popularity. Users must be able to edit, pause and delete their matching profile.

## 5 Friend rounds that create conversation

The first game should make it easier to talk, not judge who is a “better” friend.

**Proposed format**
An accepted connection invites a friend to a five-round session. They choose a category such as everyday choices, music, campus life or “guess my pick.” Both accept before it starts. The server selects a versioned question set. In the basic mode both choose their own answer; in “guess my pick,” predictions and self-answers are distinct fields.

Session states: invited → accepted → active → awaiting both commitments → revealed → next round → completed. Declined, expired, cancelled and abandoned are explicit terminal states. Only one open round exists at a time.

**Privacy and fair reveal**
- Use the established encrypted channel between the two participants for answer payloads.
- Each device first commits to a canonical answer with a cryptographic hash bound to game ID, round ID, question version and a fresh 32-byte random nonce.
- Reveal the answer and nonce over the encrypted channel only after both commitments are locked. Verify the commitment before displaying the result.
- The nonce is essential because multiple-choice answers are otherwise easy to guess from their hashes.
- Bind encrypted game messages to session and round IDs; reject replay and mismatched sessions.
- The server validates participant identity, state, deadlines, payload size and one submission per round. It cannot read encrypted answers or independently prove that a reported private score is correct.
- Commit/reveal is a game fairness mechanism layered on reviewed encrypted transport; it is not a replacement encryption protocol.

**Timing and recovery**
Use server timestamps for session deadlines. Default to relaxed rounds, with optional timed play; a timeout is unanswered rather than wrong. Invitation expiry is proposed at 24 hours and inactive sessions at 24 hours. Persist encrypted round state, support app restart and reconnect, and make retries idempotent. A departed or blocked participant ends the session safely.

**Results**
Show “You agreed on 3 of 5 picks,” shared conversation starters and one interesting difference. Do not label students toxic, inferior or romantically compatible. Private round scores remain separate from discovery DNA. Updating DNA from a round requires an explicit review and save.

No public leaderboard in v1: private answers cannot provide a server-verifiable anti-cheat leaderboard without a different trust design. Both participants must separately consent before a shared result card includes their handles. Default share cards contain only the requesting user’s information.

## 6 Visual identity and interaction design

Preserve VibeCheck’s neobrutalist personality: butter yellow, indigo, ink borders, hard offset shadows, bold headings and sticker badges. The memorable moment is a living DNA card that reorganizes into mutual traits when two friends compare profiles.

**Proposed token resolution**
Use yellow #FEF08A, indigo #4648D4 and off-white #F9F9F9 from the UIUX document; retain the documented pink, cyan, purple, success, warning and danger accents. Anybody for short display headings, Work Sans for readable body text and Space Grotesk for compact labels. These resolve conflicting earlier palettes; verify against ZIP assets before final visual approval.

Use neutral color assignment rather than gender-coded accents. Keep long paragraphs and messages in readable normal-case text. Hard shadows can use an offset solid layer for consistent Android/iOS rendering. All colors, spacing, type sizes and motion live in shared tokens.

| Surface | Main job | Signature interaction | Required fallback |
| --- | --- | --- | --- |
| Welcome | Explain the app and get started | Brief sticker entrance | Skip and immediate interaction |
| Quiz | Answer one clear prompt | Card spring and progress morph | Buttons as alternatives to swipes |
| DNA card | Understand and edit shared traits | Trait stickers assemble on save | Static readable card |
| Discovery | Choose someone to learn about | Controlled card reveal with reasons | Paginated list and empty state |
| Connection profile | Understand overlap and request contact | Shared tags connect visually | Text reasons and accessible chart description |
| Friend round | Answer and reveal together | Locked cards flip on mutual reveal | Reduced-motion reveal and reconnect state |
| Chat | Read and send reliably | Small message entrance | Stable scrolling and no decorative interference |
| Safety/settings | Make clear decisions | Restrained feedback | Plain labels and persistent error messages |

**Motion specification**
Use Expo-compatible Reanimated and gesture handling. Proposed tap feedback: 100–160 ms; navigation: 220–320 ms; a completed DNA reveal: at most about one second and never an artificial backend delay. Haptics accompany explicit actions and can be disabled. Reanimated is documented as an Expo-compatible animation library. [Expo Reanimated](https://docs.expo.dev/versions/latest/sdk/reanimated/)

Keep at most one ambient animated focal element per active screen. Stop offscreen and background loops. No random pop-up that covers typing, verification or navigation. Rotating question packs, new suggestions and optional moods create freshness; buttons do not move around while someone is using them.

Support system reduced motion, an in-app calm mode, screen-reader labels, large text, adequate contrast and a practical minimum 48-unit touch target. Test safe areas, keyboard avoidance, Android back behavior and one-handed use. Every screen needs loading, empty, offline, retry, expired-session and permission-denied behavior where applicable. Match skeleton geometry to loaded content.

Build the design system and one polished vertical slice first: verification → quiz → DNA → suggestion. Review on an actual mid-range Android phone before applying it to every screen. Design review is a milestone; a text specification is not visual QA.

## 7 Application and backend architecture

The app contains feature modules for auth, campus, DNA, discovery, connections, rounds, chat, notifications and safety. Shared UI primitives and typed API contracts keep behavior consistent. React Context handles the authentication boundary; a server-state cache handles fetching and invalidation; local component state handles temporary interactions.

Use Expo development builds for native authentication, secure local storage, encryption bindings and push testing. Expo Go alone is not the production test environment. [Expo development builds](https://docs.expo.dev/develop/development-builds/introduction/)

```mermaid
flowchart TD
  App["Android and iOS app"] --> Auth["Authentication"]
  App --> API["Authorized application operations"]
  App --> Keys["Device keys and encrypted local history"]
  Auth --> API
  API --> DB["PostgreSQL with access policies"]
  API --> Files["Private file storage"]
  API --> Events["Event outbox"]
  Events --> Push["Push delivery"]
  DB --> Live["Authorized realtime events"]
  Live --> App
```

**Backend responsibilities**
Authentication proves account identity; college verification proves only the reviewed enrollment claim. Database access policies enforce row access. Transactional server operations enforce workflow transitions. Realtime signals inform the UI of committed changes; they are not the sole durable record.

Use SQL functions for short atomic business transactions and Edge Functions for external services, notifications and carefully authorized file actions. A function that uses privileged credentials must check the caller again; privileged access bypasses ordinary row policies. Lock down function execution grants, schema access and SECURITY DEFINER search paths.

No direct client write path may bypass rate limits, moderation checks, field ownership or state transitions. User-editable metadata must never confer admin privileges. Navigation hiding is presentation, not security.

**Repository structure**
- apps/mobile: native application, navigation and feature modules.
- apps/admin: restricted operations UI, introduced when moderation workflows are ready.
- packages/contracts: shared validation and operation types.
- packages/matching: pure scoring functions and fixtures.
- packages/design: token source and shared specifications.
- supabase/migrations: versioned SQL, indexes, access policies and functions.
- supabase/functions: external integrations and notification dispatch.
- tests: policy tests, integration scenarios, game state tests and mobile end-to-end flows.
- docs: design contract, architecture decisions, threat model, runbooks and release evidence.

Notion owns the readable project plan. Version-controlled migrations and contracts own executable behavior. Link each meaningful code change to its Notion task; record any changed assumption in a decision log. GitHub can host source history when the user provides a repository; no repository has been connected or created in this task.

## 8 Database records and permission boundaries

This is the proposed logical schema. The implementation must add explicit SQL types, foreign keys, uniqueness constraints, indexes and migration tests before use. Sensitive records live outside exposed API schemas where possible.

| Record/table | Main fields | Access and write ownership |
| --- | --- | --- |
| auth.users | Managed account identity | Managed auth service; no arbitrary client writes |
| colleges | ID, name, active status | Approved users read relevant catalog; platform manages |
| college_domains | College ID, verified domain, validity | Platform-managed; never trust a client-supplied domain |
| profiles | User ID, handle, bio, avatar object key, visibility | Owner edits allowlisted fields; eligible peers receive minimal projections |
| private_accounts | User ID, private identity details, age eligibility, consent versions | Owner via controlled operations; assigned verification staff only where needed |
| college_verifications | User ID, college ID, method, state, reviewer, expiry | Server controls state; reviewer scoped to college |
| user_roles | User ID, role, scope ID, granted by | Trusted provisioning only; no self-assignment |
| committees | College ID, name, owner, status | Scoped VP manages approved fields |
| memberships | Committee ID, user ID, role, state | Transactional join/review; unique membership pair |
| question_versions | Question ID, version, choices, mapping, active | Published read; authorized content editor writes |
| matching_features | User ID, consented dimensions, tags, intent, version | Private engine table; validated owner submissions |
| profile_tags | User ID, curated tag ID, display visibility | Owner edits validated selections; peers only permitted visible tags |
| match_cache | Viewer ID, candidate ID, both feature versions, score, reasons, expiry | Server-generated; viewer-only read through eligibility-filtered operation |
| connection_requests | Sender, recipient, state, timestamps | Sender creates; recipient accepts/declines; server validates |
| connections | Canonical user pair, created timestamp | Atomic acceptance creates; no arbitrary client insert |
| blocks | Blocker, blocked, timestamp | Owner manages; server checks both directions |
| dm_threads | Thread ID, canonical pair, state | Participants only, with current policy checks |
| user_devices | User ID, device ID, public identity/prekey bundle, revoked state | Own authenticated device registration; no private keys |
| dm_envelopes | Thread/device IDs, message ID, ciphertext, protocol version, expiry | Authorized sender inserts through operation; addressed recipient fetches |
| round_sessions | Participants, question-set version, state, round index, deadlines | Participant-only, server-controlled transitions |
| round_envelopes | Session/round/sender IDs, commitment or encrypted reveal, expiry | Participants only; no plaintext answers |
| device_push_tokens | Owner/device ID, push token, enabled state | Owner registration and server delivery; never discoverable |
| event_outbox | Event ID, type, target, dedupe key, attempts, next retry | Server-only producer and worker |
| notifications | Owner, type, object reference, read cursor | Owner-only, non-sensitive display text |
| verification_artifacts | Owner, scoped reviewer, private object key, expiry | Temporary fallback only; access logged |
| reports | Reporter, subject, category, voluntarily supplied evidence, state | Reporter sees status; assigned safety staff review |
| moderation_actions | Case, actor, decision, reason, expiry, appeal | Authorized staff only; audited |
| consent_events/deletion_jobs | User, policy version or deletion state, timestamps | Controlled owner request and server execution |

Avoid members[] and connections[] arrays as the canonical relationship store. Join tables give clearer permissions and transactional uniqueness. Index memberships by user and committee, connections by both participants, messages by thread and cursor, suggestions by viewer/expiry, and pending reviews by college/state. Validate query plans on synthetic 4,000-user data.

**Required access test identities**
Anonymous visitor, pending student, active student, blocked student, different-college student, suspended student, scoped VP, unrelated VP and platform operator. Test both read and write attempts directly against APIs, not only through the UI.

Row Level Security is one layer of the access model, supported by grants and server-owned operations. Enable it on exposed tables and test policy interactions. [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security)

**Sensitive separation**
Never return real names, emails, verification images, device tokens, hidden tags, raw questionnaire answers or private keys in a discovery payload. Keep generic notification previews. Sensitive information must also be absent from analytics, error reports and logs.

## 9 Authentication and verification

**Primary proposal**
Use managed Google sign-in and, for the iOS release, an appropriate Sign in with Apple option unless a verified store-policy exception applies. Follow supported native/PKCE flows, validate redirect destinations and support account linking without merging unrelated accounts. Apple relay email alone does not prove college affiliation.

Prefer verified institutional email identity from an approved college domain. A typed address, a username suffix or possession of a general Google account does not establish enrollment. Maintain server-controlled domain mappings and handle alumni, expired accounts and colleges that do not issue email.

For colleges without usable institutional OAuth, use an audited in-person campus verification process or a restricted review fallback. A one-time code is valid only after an authorized verifier has checked enrollment; a widely shared invite code is not college verification.

College email OTP remains an option, but production email delivery must be configured and budgeted. Supabase’s default email service is restricted to authorized team addresses and is not a production mail service. [Supabase SMTP](https://supabase.com/docs/guides/auth/auth-smtp)

**If email codes are enabled**
Use short-lived single-use codes, store a server-side protected verifier rather than plaintext, bind codes to account and purpose, limit attempts, throttle resend and return generic account-existence responses. Proposed limits: five verify attempts, 60-second resend cooldown and a small per-account daily send cap. Actual limits must be exercised against legitimate campus signup bursts.

**Identity artifact fallback**
Do not routinely collect college ID images if an adequate verification route exists. If temporarily necessary, require explicit explanation and consent, redact unnecessary fields, strip image metadata, use a private bucket and short-lived reviewer access, and delete after the review window. Proposed operational retention: delete within 72 hours after a final decision, with a seven-day maximum unless a documented case hold applies. These are proposed product settings requiring review, not a statement of legal retention obligations.

Only assigned verification staff see these artifacts. An ordinary committee VP should not receive access to every student's identity documents. Keep a verification outcome and audit reference, not a permanent ID-photo archive.

**Sessions and roles**
Use OS-protected storage for refresh tokens and cryptographic key material, with tested SDK persistence adapters. Keep ordinary preferences in regular local storage. Clear caches, stop subscriptions and revoke device registrations on logout/account change. Handle token expiry, revoked access, OAuth cancellation, account linking and device loss explicitly.

SecureStore has platform-specific persistence and backup behavior; test reinstall and device migration rather than assuming keys will always survive or always disappear. [Expo SecureStore](https://docs.expo.dev/versions/latest/sdk/securestore/)

Require MFA for operators and sensitive role changes. VPs are approved and scoped by trusted server-side administration; the student “Admin” choice can start an application, never grant the role.

## 10 Encryption and the security programme

**Encryption scope must be truthful**

| Data | Protection proposed | Can the application server read it? |
| --- | --- | --- |
| One-to-one DM text | End-to-end encrypted between devices | No plaintext by design |
| Private friend-round answers | Encrypted participant channel | No plaintext by design |
| Raw onboarding answers | Private device draft by default | Not uploaded by default |
| Consented matching features | TLS, restricted database access, provider encryption at rest | Yes, for matching |
| Discoverable profile fields | TLS and scoped permissions | Yes |
| Verification fallback images | Private storage, short retention, restricted reviewers | Authorized verification service/staff can |
| Reports submitted by a participant | Explicitly shared evidence and restricted case storage | Yes, only the selected evidence |
| Future moderated campus rooms | Separate scope decision before launch | Proposed readable moderation model; never label E2EE |

TLS protects traffic in transit. Encryption at rest protects stored media/database layers. E2EE keeps message decryption keys on endpoints. These protections solve different problems. If the requirement is that the server cannot see even matching features, the matching architecture must change to an on-device or specialized privacy-preserving design; this plan does not claim that capability.

**E2EE implementation gate**
Evaluate a maintained implementation of an established asynchronous messaging protocol with forward secrecy and recovery after key compromise. Signal’s Double Ratchet specification is a reference, not instructions to invent a new cipher. libsignal’s own repository states that external use is unsupported, so it is not an automatically supported React Native dependency. Native binding feasibility, current maintenance, license obligations and expert integration review must be resolved in a dedicated spike. [Signal specification](https://signal.org/docs/specifications/doubleratchet/) · [libsignal repository](https://github.com/signalapp/libsignal)

The spike must demonstrate two real devices establishing keys, asynchronous delivery, replay rejection, tamper detection, out-of-order messages, key changes and reinstall behavior on Android and iOS. No production private messaging until this gate passes. If it fails, report the blocker and keep chat disabled; never quietly substitute plaintext under an encryption badge.

**Key lifecycle**
- Device-generated identity/session keys; only public prekeys go to the service.
- Atomic prekey consumption and replenishment; key identity bound to the authenticated device.
- Safety-number/QR verification and visible key-change warnings. Trust on first use does not eliminate a malicious server's first-contact key substitution risk.
- Initially one active messaging device per account. Explicit replacement revokes the old device and informs contacts.
- Encrypted local history using a reviewed encrypted database integration; protected local database key.
- No server-held master decryption key, hardcoded key, shared secret for all users or plaintext lastMessage field.
- Lost device without an approved transfer/backup means lost old private history. Explain before activation.
- Backup/recovery is a separate future encryption design. Account recovery alone must not reveal historical messages.
- Optional read receipts, generic push messages and limited metadata retention.

**Threat model and controls**
Account takeover: managed auth, operator MFA, session revocation, secure token storage and sign-in anomaly review.
Broken authorization: RLS, least privilege, scoped roles, field allowlists and negative policy tests.
Spam and scraping: request caps, bounded discovery pages, server rate limits, abuse reports and invitation pacing.
Message abuse: mutual connection before messaging, immediate block enforcement, voluntary report evidence and an accountable safety queue.
Key compromise: secret manager, rotation procedures, separate environments, dependency scanning and protected build signing.
Operational failure: durable outbox, idempotency, reconnect backoff, backups, restoration rehearsal and release rollback.
Client compromise: assume the APK can be inspected and requests forged; never depend on hidden client code. Device integrity signals may supplement controls but do not replace them.

Use OWASP MASVS as the mobile security review baseline. This is a review programme, not a certification claim. [OWASP MASVS](https://mas.owasp.org/MASVS/)

**Before public enrollment**
- [ ] Resolve the exposed Cloudinary secret and audit access.
- [ ] No server secrets in source, mobile bundle, Notion examples or logs.
- [ ] Anonymous, self-approval, cross-college, spoofed sender and cross-thread access tests fail safely.
- [ ] Approved encryption integration and key lifecycle evidence exist.
- [ ] No known unresolved critical/high exploitable findings.
- [ ] Named incident owner, key-rotation runbook and vulnerability reporting route exist.
- [ ] Qualified independent review is arranged for cryptographic integration and sensitive access paths; funding or volunteer review is an explicit resource dependency.

## 11 Operations APIs and reliable behaviour

All operations accept versioned validated payloads. Derive actor identity from the authenticated session, never from a caller-supplied user ID. Return stable error codes translated into clear app copy.

| Operation | Transaction and validation | Failure/retry contract |
| --- | --- | --- |
| complete_profile | Reserve normalized unique handle; create private/public records separately | Idempotent; unique-index conflict gives handle alternative |
| submit_verification | Validate method, college and proof; create pending request | Duplicate submission returns existing request |
| review_verification | Check reviewer scope; lock pending request; record decision and event | Repeated approval cannot duplicate membership |
| save_dna | Validate consent, features and version; increment profile feature version | Reject stale edits or request explicit merge |
| get_suggestions | Eligibility filters, bounded scoring/cache, minimal projection | Return coverage and empty reasons, never fabricated people |
| send_connection_request | Check blocks, status, limits, existing pair and cooldown | Unique pair prevents concurrent duplicates |
| accept_connection | Lock request; verify recipient; create one connection and thread | One atomic transition and deduplicated notification |
| send_envelope | Check active device, accepted connection, blocks, size, protocol and message ID | Unique client message ID; retry cannot duplicate |
| start/respond_round | Validate participants, transition, current question and deadline | Versioned session state prevents stale responses |
| block_user | Store block, cancel invitations, deny new DMs, filter discovery and terminate active round | Server takes effect even if old UI remains visible |
| report_content | Accept selected evidence and explanation; create safety case | Idempotent case submission; private acknowledgement |
| request_deletion | Reauthenticate; mark deletion pending; schedule scoped cleanup | Visible job status; retries safe; no permanent orphan records |

Store source events and outbox rows in the same transaction. Deliver notifications after commit, retry with backoff and deduplicate by event ID. A failed push must not undo a connection or lose a message. Remove invalid push tokens.

Optimistic UI is appropriate for a pending sent message or edited preference, with visible failure/retry. It is not proof of verification, role promotion or final game completion. Limit live subscriptions to the foreground inbox and active thread/round. Reconnect with a durable cursor; detect missed events. Preserve text drafts across transient failures in encrypted local storage.

Use HTTPS everywhere, strict payload-size limits and database statement timeouts. No plaintext message bodies or ID data in telemetry. Track request ID, route, latency and sanitized error category.

## 12 Free pilot budget and scaling conditions

A free plan is a constrained pilot environment, not an uptime guarantee. “4,000 users” must be split into registered users, daily active users, peak simultaneous devices, messages, downloads and retained history.

**Current published allowances checked for planning**
Supabase Free lists 50,000 monthly active auth users, 500 MB database, 1 GB file storage, 5 GB egress and a separate 5 GB cached-egress allowance, 200 concurrent Realtime connections, 2 million Realtime messages/month and 500,000 Edge Function invocations. It does not include automatic backups or an uptime SLA and may pause after inactivity. Do not treat cached and uncached egress as interchangeable capacity. [Supabase pricing](https://supabase.com/pricing)

Realtime additionally has per-second limits; the free tier lists 100 messages/second and 200 connections. Fan-out and presence count towards traffic, so one posted message may create many delivery events. [Realtime limits](https://supabase.com/docs/guides/realtime/limits)

Older documents claim Firebase Storage works indefinitely on Spark without billing. The official Storage change requires Blaze billing, with the requirement starting February 2026. No-cost usage allowances can exist on a billing-enabled plan, but this is different from the user's no-billing constraint. [Firebase Storage changes](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024)

**Illustrative workload model—not a benchmark**

| Scenario with 4,000 registrations | Daily active users | Messages per active user/day | Monthly messages | Assumed peak connections | Assessment |
| --- | --- | --- | --- | --- | --- |
| Quiet pilot | 200 | 10 | 60,000 | 40 | Plausible free test after measurement |
| Engaged pilot | 400 | 10 | 120,000 | 100 | Tight; retention, egress and burst testing matter |
| Strong adoption | 800 | 20 | 480,000 | 240 | Exceeds connection allowance; budget or scope change required |

At an assumed 1.5 KB stored envelope, 120,000 messages consume about 180 MB before indexes, other records, multi-device copies and protocol overhead. At 480,000, that becomes about 720 MB before overhead. Actual sizes require measurement. These estimates assume one envelope per message; additional receipts and game events add traffic.

For 400 daily active users viewing ten new 15 KB avatar thumbnails per day, image transfer alone is about 1.8 GB/month. At twenty 30 KB thumbnails it is about 7.2 GB/month. Caching can help, but private URL expiry and access checks affect cache reuse. The pricing auth quota does not solve these limits.

**Proposed pilot controls**
- Default to generated avatars. If photos ship, one compressed photo per user, small thumbnail, no video/GIF upload, no DM attachments.
- Keep discovery pages small and avoid repeated full-profile downloads.
- No always-on public campus feed; no global presence broadcast.
- Keep one foreground Realtime socket per device and subscribe only where needed.
- Explicit server ciphertext retention: delivered envelopes up to seven days after acknowledgement, all undelivered envelopes at most 30 days. Local encrypted history remains on the device; there is no promise of indefinite cloud history.
- Expire private round envelopes after seven days; only users' explicitly retained local results survive.
- Bound match-cache rows and delete expired entries. Keep operational logs short and redact payloads.
- At 60% monthly quota, investigate; at 80%, pause growth campaigns and reduce optional refresh; at 90%, gate new invitations/expensive optional features. Never silently discard a message presented as delivered.
- Reserve a conservative operational connection ceiling below the provider limit, initially 150; validate during load tests.
- Maintain an encrypted backup and restore process for database records and essential objects. Free platform backup exclusions mean this needs an owner and storage destination.
- Do not split production traffic across throwaway free accounts to evade quotas.

**Unavoidable launch/resource costs**
Google Play registration is US$25 one time. Apple Developer Program membership is generally US$99 per year, with local pricing and limited eligibility-based waivers. Both are separate from hosting. A directly installable signed Android APK can support a campus pilot before store submission; an iOS IPA is not a universally sideloadable equivalent. [Google Play registration](https://support.google.com/googleplay/android-developer/answer/6112435?hl=en) · [Apple enrollment](https://developer.apple.com/programs/enroll/)

The Expo free Update tier lists 1,000 monthly active users; do not assume OTA updates to all 4,000 active users will be free. Use signed store/APK releases for the initial update path and separately evaluate OTA spending. Build capacity is also finite. [Expo pricing](https://expo.dev/pricing)

Domain, production email delivery, protected backup storage, independent security review, test devices and operator time need explicit ownership. A zero-infrastructure-spend pilot is plausible; a permanently free Instagram-scale service is not established.

## 13 Safety privacy retention and future monetization

**Safety is part of the first release**
Provide in-app report and block from profiles, chat and rounds. Community rules prohibit impersonation, harassment, threats and non-consensual sharing. A scoped moderator can act on assigned reports, record reasons and support appeals. Set a practical review schedule and pause enrollment if reports exceed operator capacity.

For encrypted DMs, a reporter explicitly selects messages to submit as evidence; that selected plaintext becomes readable to safety staff. Do not add a hidden operator key or silently upload conversations. A screenshot or report is evidence to review, not infallible proof.

Both major stores have user-generated-content obligations. Google specifically requires relevant reporting/blocking mechanisms even for verified school communities; plan moderation as an ongoing operation. [Google Play UGC policy](https://support.google.com/googleplay/android-developer/answer/9876937?hl=en)

**Privacy and lifecycle**
Publish plain-language notices covering identity verification, matching features, private messaging scope, metadata, notifications, analytics, retention, reports and deletion. Record consent versions. Users can pause discovery, hide selected displayed traits, disable presence/read receipts, export available data and request deletion.

Reauthentication starts deletion. Immediately stop discovery and new social actions; the job removes profile, feature, media and device records and resolves pending jobs. Apply deletion tombstones after a backup restore so deleted profiles are not resurrected. Explain that recipient-held messages and screenshots cannot be remotely erased by an account-delete button. Define case holds and backup expiry with professional review before launch.

Google Play calls for both an in-app deletion pathway and a web resource for eligible account-based apps. Apple also has account deletion and privacy requirements. Prepare accurate privacy labels and deletion behavior before submission. [Google account deletion](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en) · [Apple review guidelines](https://developer.apple.com/app-store/review/guidelines/)

The 18+ pilot proposal reduces initial product scope; it is not a claim that age screening removes all legal obligations. Before accepting real students, review applicable Indian privacy, children’s-data and incident-response obligations with someone qualified. Do not assume a college-only label is a legal exemption.

**Monetization later**
Keep verification, blocking, reporting and encryption available to everyone. Candidate paid features: optional cosmetic DNA themes, extra voluntary game packs and useful committee organizer tools. Campus sponsorships must be clearly labelled. Do not sell private answers, identity documents, matching traits or private chats, and do not give paying users a fake compatibility boost.

Add a future entitlement boundary and versioned feature flags so payments do not require a redesign. Actual purchase implementation comes later with server-side receipt validation, refunds/restores and then-current store billing requirements. Do not add subscriptions or an ad SDK to v1 merely for future readiness.

**Marketing sequence**
Start with a 50–100-person pilot at one campus. Use voluntary shareable DNA cards and example friend rounds for Instagram. Avoid exporting another student's identity without consent. Recruit a cohort together to improve discovery density; do not launch broad ads while there are few relevant matches. Measure mutual connections per invite cohort. Referrals must not block necessary account changes or pressure students to expose contacts.

## 14 Testing monitoring and recovery

Testing runs through development, not only at the end. This task performed a documentation and source-policy review; the tests below are future release gates, not completed results.

| Layer | What to test | Release evidence |
| --- | --- | --- |
| Static quality | Strict TypeScript, lint, dependency compatibility, secret scan | Passing CI for the release commit |
| Matching | Missing inputs, duplicate tags, weighting, bounds, deterministic scores, stale cache, eligibility | Golden fixtures plus property-based invariants |
| Game state | Double submit, simultaneous commits, invalid reveal, timeout, restart, abandon, blocked opponent | Deterministic state-transition tests |
| Database policies | Anonymous, pending, cross-college, wrong VP, forged sender, private data access | Negative and positive policy matrix |
| Transactions | Concurrent accept, duplicate username, retries, outbox failure, race with block | Integration tests against migrated database |
| E2EE | Tampering, replay, order changes, key rotation, device replacement, nonce handling, recovery limits | Two-device protocol tests and qualified review |
| Native journeys | Sign-in, verification, DNA, connection, round, chat, report, deletion | Android and iOS build/device evidence |
| Resilience | Offline launch, reconnect, lost push, token expiry, network change, app killed, low storage | Reproducible failure scenarios and recovery results |
| Accessibility/UI | Screen reader, reduced motion, large text, keyboard, narrow screen, dark system setting | Device walkthrough and visual checks |
| Performance/cost | Synthetic campus, daily use, bursts, image egress, database growth | Measured report with environment and workload |
| Release/update | Signed artifact, fresh install, upgrade from previous version, rollback, migration compatibility | Install and upgrade checklist |
| Recovery | Database restore, essential media, deletion tombstones, secret rotation | Dated recovery rehearsal |

**Proposed performance gates**
On a named mid-range Android device: cold start to useful UI around three seconds or less, responsive typing while background requests run, no repeated jank in the DNA interaction, and no crash in the main journey. On a specified mobile network: p95 suggestion response within one second and visible message delivery within two seconds when both devices are connected. Record device, OS, build type, network and sample size; do not market these as measured until tested.

Create synthetic data for 4,000 users with representative memberships, tags and messages. First load-test locally/staging at 40, 100 and 150 live devices. Test 240-connection capacity rejection/recovery locally or in an explicitly approved environment rather than deliberately overrunning the production free plan. Also model simultaneous launch-event bursts and repeated reconnects.

**Observability**
Capture sanitized crash reports, API p50/p95 latency, failure rates, queue lag, push failures, auth failures, encryption/decryption error categories, DB size, object storage, egress, connections and moderation backlog. Include release and matching-version identifiers. No answers, message contents, ID images or secret tokens in logs. Analytics must be minimal and purpose-specific.

Start with service dashboards and a small app-owned operational summary; select any third-party crash vendor only after reviewing its free allowance and data handling. Sample telemetry and bound retention. A huge analytics stack can cost more than the pilot.

**Recovery runbook**
Detect → classify impact → pause affected feature or enrollment → preserve restricted evidence → revoke exposed credentials/sessions as appropriate → deploy a tested fix or roll back → verify recovery → communicate accurately → record the incident and follow-up tests. Assign a human operator for launch days.

Target daily encrypted database exports and weekly restore rehearsals during the pilot, with recovery point up to 24 hours and an initial restoration objective of four hours once an operator is available. These are proposed operational targets, not service guarantees. Confirm secure backup storage, schedule reliability and actual restoration time before launch.

## 15 Build release and updates

**Environment separation**
Local development uses synthetic students and test identities. Staging uses a separate project and test signing configuration. Production has protected secrets, scoped operators and no seeded fake users. Migrations, question-bank versions and feature flags are checked into source control; secrets are not.

**Build outputs**
- Android development build for native integration.
- Signed Android APK for direct testing.
- Signed Android AAB for Google Play.
- Signed iOS archive/build for TestFlight and App Store distribution.
- Release notes, asset inventory, dependency/license record and test evidence tied to a commit.

Use supported signing workflows; back up upload/signing credentials securely, verify ownership and retain recovery instructions. User-owned accounts must accept agreements and pay fees themselves. No account enrollment, payment or store submission occurred in this planning task.

For applicable newer personal Play accounts, current guidance requires at least 12 testers continuously opted in for 14 days before applying for production access. Passing that period does not itself guarantee approval. [Google testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465?hl=en)

**Store readiness**
Provide real screenshots, accurate app description and content rating, privacy/support/deletion URLs, reviewer access and instructions, moderation contacts, permissions explanations and encryption/export-compliance responses. Ensure the reviewer can complete the flow without an actual college ID or an unresponsive manual queue, through an isolated documented review account. Do not ship a public auth bypass for this purpose.

For Apple, review login-service equivalence, UGC, privacy, deletion, payments and downloaded-code rules against the actual release implementation. [Apple review guidelines](https://developer.apple.com/app-store/review/guidelines/)

**Updating after launch**
- Question packs and harmless presentation configuration can change as versioned validated data.
- Backend migrations use an expand-then-contract pattern so the previous mobile release continues to work.
- Native modules, permissions and incompatible runtime changes require a new store binary.
- JavaScript/asset OTA updates, if enabled later, must match the installed runtime and comply with store rules. Use separated channels, gradual rollout, compatibility tests and rollback. [Expo runtime versions](https://docs.expo.dev/eas-update/runtime-versions/)
- A feature flag can hide an incomplete feature, but cannot replace backend authorization.
- Check minimum compatible client version for genuinely incompatible changes, with clear update instructions.
- Do not break working older apps by renaming/removing backend fields on the day a new binary is submitted.

Roll out to internal testers → 50–100 verified students → 300 → a measured 1,000 → up to 4,000 registrations only while reliability, safety and budget gates remain green. The numbers are rollout checkpoints, not promised free capacity.

## 16 Implementation milestones and work checklist

The older one-hour estimates for matching, encryption-adjacent chat and security are not reliable production estimates. A preliminary planning range is 10–16 engineering weeks for the scoped pilot with regular founder feedback and capable implementation support; cryptographic integration, independent review, account access and store review can extend it. Re-estimate after the ZIP audit and native/encryption spike. AI accelerates work but does not remove review or device-testing dependencies.

Every implementation task should fit a reviewable one-to-two-day increment where possible. Record owner, priority, dependency, acceptance criteria, code link, test evidence and status. Do not mark completion from a screenshot alone.

**Milestone 0 — Canonical source and decisions**
- [ ] Receive ZIP including package.json, lockfile, app configuration, src, assets and any migrations.
- [ ] Exclude production .env, service-account credentials and signing keys from the ZIP.
- [ ] Identify which Expo/web prototype is authoritative; inventory implemented, placeholder and missing screens.
- [ ] Confirm code/assets ownership and third-party licenses.
- [ ] Confirm pilot college, age scope, verification method and budget boundaries.
- [ ] Resolve exposed server secrets and verify intended cloud projects.
- [ ] Record backend and encryption-scope decisions.
Acceptance: reproducible baseline or a precise failure report, plus a migration/rebuild inventory.

**Milestone 1 — Feasibility and visual direction**
- [ ] Build an Android and iOS native shell with the selected supported dependencies.
- [ ] Prove E2EE library/binding and secure local history feasibility on two devices.
- [ ] Review license and maintenance constraints; arrange qualified security review.
- [ ] Resolve design tokens and build buttons, cards, inputs, sheets and state components.
- [ ] Prototype quiz, DNA card, match explanation and friend-round reveal.
Acceptance: tested native feasibility and a clear design direction; unresolved encryption issues remain release blockers.

**Milestone 2 — Secure identity vertical slice**
- [ ] Create versioned schema, RLS/grants, role bootstrap and negative policy tests.
- [ ] Implement sign-in, account linking, session recovery and approved college verification.
- [ ] Implement profile, pending/rejected flows and scoped operator review.
- [ ] Complete deletion/export skeleton, privacy copy and private media controls.
Acceptance: one student can be verified without self-approval; another student cannot retrieve their private data.

**Milestone 3 — DNA and discovery**
- [ ] Seed versioned question bank; local draft/resume and consented feature submission.
- [ ] Implement category-balanced scoring, coverage and explanations.
- [ ] Add indexed candidate filtering, bounded cache and invalidation.
- [ ] Implement requests, atomic acceptance, declines and blocks.
Acceptance: two real test accounts complete the core matching journey with no fabricated scores.

**Milestone 4 — Private connection experience**
- [ ] Integrate approved E2EE key lifecycle and local history.
- [ ] Add durable envelope delivery, generic push and retry/idempotency.
- [ ] Implement five-round sessions, commitments, encrypted reveal and reconnect.
- [ ] Test device replacement and history-loss explanations.
Acceptance: two-device DM and round flows pass normal and adversarial scenarios.

**Milestone 5 — Operations and complete UX**
- [ ] Build report review, suspension, appeal and audit trails.
- [ ] Finish settings, notification preferences, accessibility and reduced motion.
- [ ] Implement retention jobs, quota dashboard and encrypted backup/restore.
- [ ] Finish all empty, offline, denied, stale, loading and failed states.
Acceptance: a named operator can run the pilot and recover from a simulated incident.

**Milestone 6 — Hardening and closed pilot**
- [ ] Run load/cost model, security review and full native regression.
- [ ] Fix critical/high exploitable issues and key workflow defects.
- [ ] Produce signed APK/AAB and iOS test build.
- [ ] Recruit real testers, collect structured feedback and publish known limitations.
Acceptance: the scoped app works on real devices, has measured budget headroom and a functioning moderation process.

**Milestone 7 — Store launch and iteration**
- [ ] Complete account/store requirements, reviewer access and privacy disclosures.
- [ ] Submit approved release artifacts under the owner's accounts.
- [ ] Monitor phased rollout and roll back on concrete regressions.
- [ ] Evaluate later features using engagement, trust and cost evidence.
Acceptance: store distribution when approved, and an operable update process.

**Current status**
Source/document assessment complete within the stated limits. Blueprint prepared. All implementation, native build, security-test and store-release milestones remain not started.

## 17 Ideas after the first version and next decisions

**Ideas worth experimenting with**
1. Same Wavelength: five hidden picks followed by a shared reveal and one conversation starter. This is the core v1 round.
2. Plot Twist: privately show one interesting difference alongside common interests, so matching does not become an identical-person contest.
3. Study Sidekick: voluntary short-lived study intent within the verified college; no exact live location.
4. Duo DNA: a share card generated only after both friends choose what is visible.
5. Campus Side Quest: a small opt-in activity such as a puzzle or photo-free campus challenge; needs safety/moderation design before launch.
6. Quiet Mode: students can ask for asynchronous, low-pressure connections without public labels.
7. Seasonal question packs: exams, festivals and freshers' week, using versioned content instead of expensive generative AI on every interaction.

Do not add all of these now. The useful test is whether a feature helps two students start or sustain a comfortable conversation.

**Founder decisions to settle before implementation**
- Upload the incomplete app ZIP so we can preserve work that is actually useful.
- Confirm initial college and whether the proposed 18+ pilot is acceptable.
- Choose the practical verification route given college email availability.
- Confirm the proposed privacy boundary: E2EE for private DM/round content, server-visible consented matching features.
- Confirm whether postponing campus-wide Yap Zones and public leaderboards to the next release is acceptable.
- Identify account owners, two test devices, a moderator, a backup operator and any security-review support.
- Confirm when store fees can be funded; a signed Android pilot can precede store launch.

These are recorded as decisions, not assumptions silently implemented. Documentation creation is authorized; payments, account ownership changes, live data migration, credential rotation and public launch are separate actions.

**Sources**
Primary product sources: the seven supplied VibeCheck Word documents and nine support files listed in the assessment.
- [VibeCheck root](https://app.notion.com/p/365c162236308091890bd54cbe4e0167)
- [Historical Summary](https://app.notion.com/p/365c162236308042bc3ce33dc1a6177d)
- [Friend-round ideas and ID-storage concern](https://app.notion.com/p/369c1622363080139685e7639c1dc601)
- [Earlier web-port proposal](https://app.notion.com/p/374c1622363080539648c0b54e1a3bf0)
- [Detailed User Flow](https://app.notion.com/p/38dc1622363080f59861dc193ff454d3)

Official technical and pricing sources are linked beside the relevant claims. Provider quotas, SDK support and store rules must be rechecked at implementation and submission. The weighting formula, suggested limits, rollout sizes, retention windows and milestones are this blueprint's proposals, not facts asserted by those sources.

