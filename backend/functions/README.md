# Firebase Functions backend

## Expanded DNA Stage B (local only)

`saveDNAAnswer`, `saveDNAHighlights`, `shareDNAAnswer` and `readSharedDNA` are
implemented in `src/dna.cjs`. They authorize approved student membership inside
transactions, validate the shared generated catalogue model, reject stale edits,
deduplicate retries and keep canonical private records separate from explicitly
shared answer/highlight projections. VPs cannot read private/shared answers;
connections audience is rejected. No DNA service/rules are deployed.

Run `npm --prefix apps/mobile run import:dna-catalogue` after changes to the
canonical content/mobile typed validator. Generated `src/catalogue.v1.json` and
`src/catalogue-validator.cjs` are checked against their source by catalogue tests.
Use the fresh demo build/backend/rules/browser runner described in
[DNA_CATALOGUE.md](../../docs/architecture/DNA_CATALOGUE.md). Dedicated fixtures
are synthetic and local; no cloud credentials/data/billing are involved.

The college-onboarding callables in `index.js` use Firebase Auth and Firestore through the Admin SDK. The local suite starts Auth, Firestore and Functions under the emulator-only project `demo-vibecheck-local`:

```powershell
npm --prefix apps/mobile run test:onboarding-backend
```

The functions package targets the officially supported Node.js 22 Cloud Functions runtime. Local CLI execution may use the installed host Node version; Firebase CLI prints a warning if it differs. The test runner extends function discovery timeout because cold package discovery on Windows can exceed Firebase CLI's short default.

Implemented callables: `listCollegeDirectory`, `submitEnrollment`, `resubmitEnrollment`, `listPendingEnrollments`, `reviewEnrollment`, and one-time `bootstrapCollegeCreator`. They keep applications private, require a server-owned matching college-email proof, authorize VP queue/review against the same college, return a minimized queue without phone numbers, and issue membership only from server transactions. Repeated submit/review operations are handled idempotently. The emulator tests create synthetic accounts and proof records through Admin SDK only.

No ID image/path is accepted or stored. Direct client Firestore reads/writes to the directory, verification proofs, applications and audit events are denied. Client membership writes remain denied. See [College onboarding backend](../../docs/architecture/ONBOARDING_BACKEND.md) for the flow, bootstrap runbook, and limits.

The Expo client callable wrapper connects only in explicit emulator mode. It refuses to call a cloud Functions endpoint in development mode because no service has been deployed. The local preview approval screen is separate and never writes memberships.

Production email-verification delivery, private ID storage, directory governance, rate limits/App Check policy, mobile submission/review UI and deployment review remain pending. No service has been deployed and billing has not been enabled.
