# Architecture
Decision: one modular Firebase backend and one Expo application with separate student and VP route groups. This follows the supplied mobile TRD and keeps operations practical for a small team. There is no evidence of Instagram's internal folder structure here and no need to copy its infrastructure.

```mermaid
flowchart TD
  App["Expo mobile app"] --> Auth["Firebase Auth"]
  App --> Read["Scoped reads and realtime listeners"]
  App --> Write["Privileged callable commands"]
  Read --> Rules["Firestore and Storage rules"]
  Rules --> Data["College-scoped records and files"]
  Write --> Fn["Modular Cloud Functions"]
  Fn --> Data
  Fn --> Queue["Idempotent delivery jobs"]
  Queue --> Push["Push and email providers"]
  App --> Keys["Device secure keys"]
  Keys --> Cipher["E2EE ciphertext transport"]
  Cipher --> Data
```

The diagram is the target architecture, not a description of live integrations. Current state providers persist on the device. Service adapters replace them progressively. Commands enforce roles independently of navigation or local provider state. Direct database reads use rules and bounded indexes; sensitive mutations use Functions.

Use dev/staging/production separation, typed contracts, emulator tests and redacted structured logs. Extract a service only after measured scaling/operational requirements justify it. No speculative microservices.
