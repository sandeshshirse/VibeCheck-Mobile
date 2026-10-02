# Firebase local foundation

The default Firebase project is `demo-vibecheck-local` in `.firebaserc`. Its `demo-` ID is an emulator-only project; it is not a real Firebase project and must not be used to configure a cloud project. No credentials or production fallback are configured.

Start only the local Auth and Firestore emulators from the repository root:

```powershell
firebase emulators:start --only auth,firestore --project demo-vibecheck-local
```

Auth listens on `127.0.0.1:9099`, Firestore on `127.0.0.1:8080`, and the Emulator UI on `127.0.0.1:4000`. Use a Firebase Auth test account and the emulators only. Do not upload sample profiles or ID images. Storage stays deny-all and is not part of this phase.

`firestore.rules` separates college-scoped public profiles from owner-only `privateUsers/{uid}` documents. A public profile is readable only by an approved member of that college, and editable only by its owner. Membership documents are owner-readable but client writes are always denied. No rule trusts a Google sign-in email as college verification. ID records, enrollment decisions, role changes, VP rosters, messages and all other paths remain denied until a trusted backend and emulator tests exist.

The allow/deny rules test suite is at `apps/mobile/tests/firebase-rules.test.mjs` and runs with `npm run test:firebase-rules` from the repository root. The test file is ready, but its first emulator run is pending: Firebase CLI recognized the demo project and received HTTP 200 for the Firestore emulator artifact, then stalled while streaming the artifact and never started either emulator. Do not deploy or wire app writes until this suite passes. Never deploy historical rules from `docs/reference`.

## Authentication integration decision

The Firebase JavaScript SDK 12.19.0 is installed as the Expo-compatible universal-app SDK. Use explicit emulator/development modes and React Native AsyncStorage persistence. Missing or unknown mode/configuration throws `FirebaseConfigurationError`; the current UI is not wired to the adapter and still uses preview state.

`apps/mobile/src/services/firebase` contains the typed client, Auth/session adapter and profile repository. The Google adapter accepts the native provider's ID token and exchanges it for a Firebase credential. No native Google provider package or Firebase/Google project IDs are configured here. Google account email verification is an authentication claim; it does not grant a college membership or approval status. College verification and membership must come from separate trusted review flows.

Expo's current Google authentication guide lists `react-native-nitro-google-signin` and `@react-native-google-signin/google-signin`; both use custom native code, config plugins and a development build, and do not work in Expo Go. Choose/configure one only after Firebase/Google project details and Android/iOS app identifiers are available. No live sign-in claim is made from emulator preparation.
