# Backend scaffold
Use a modular Firebase Functions backend first. The pure policies in src/domain are executable and tested; no Firebase callable or event handler is exported yet.
Future handlers: validate ID token/App Check, validate payload, verify scoped membership/permissions, perform atomic transaction, record redacted audit event, enqueue delivery with idempotency.
Choose current supported Node/Firebase SDK versions during Milestone 1, create a functions package/lockfile then, and configure firebase.json functions.source. It is deliberately omitted now so this skeleton cannot be mistaken for deployable services.
