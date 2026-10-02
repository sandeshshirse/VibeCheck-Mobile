# Firebase local foundation

The default Firebase project is `demo-vibecheck-local` in `.firebaserc`. Its `demo-` ID is an emulator-only project; it is not a real Firebase project and must not be used to configure a cloud project. No credentials or production fallback are configured.

Start only the local Auth and Firestore emulators from the repository root:

```powershell
firebase emulators:start --only auth,firestore --project demo-vibecheck-local
```

Auth listens on `127.0.0.1:9099`, Firestore on `127.0.0.1:8080`, and the Emulator UI on `127.0.0.1:4000`. Use a Firebase Auth test account and the emulators only. Do not upload sample profiles or ID images. Storage stays deny-all and is not part of this phase.

`firestore.rules` separates college-scoped public profiles from owner-only `privateUsers/{uid}` documents. A public profile is readable only by an approved member of that college, and editable only by its owner. Membership documents are owner-readable but client writes are always denied. No rule trusts a Google sign-in email as college verification. ID records, enrollment decisions, role changes, VP rosters, messages and all other paths remain denied until a trusted backend and emulator tests exist.

The allow/deny rules test suite is at `apps/mobile/tests/firebase-rules.test.mjs` and runs with `npm run test:firebase-rules` from the repository root. It passed 5/5 against the actual Firestore emulator using `demo-vibecheck-local`. Coverage includes unauthenticated access, public profile allowlists (including phone and ID path rejection), private record ownership/isolation, approved college scope, and denied self-approval/admin role writes. Do not deploy these rules until they receive review. Never deploy historical rules from `docs/reference`.

The earlier emulator download stalled because the inherited `HTTP_PROXY`, `HTTPS_PROXY` and `ALL_PROXY` pointed to `127.0.0.1:9`, where no proxy was listening. Direct TCP to Google storage and npm registry was reachable; Node could read the Firestore emulator artifact headers after removing the proxy variables. Firebase CLI then needed permission to launch Java and write its per-user config. Retrying once with the proxy removed and those permissions succeeded. Cache `C:\Users\Sandesh\.cache\firebase\emulators` to avoid downloading the 138 MB Firestore JAR again.

## Authentication integration decision

The Firebase JavaScript SDK 12.19.0 is installed as the Expo-compatible universal-app SDK. Use explicit emulator/development modes and React Native AsyncStorage persistence. Missing or unknown mode/configuration throws `FirebaseConfigurationError`; the existing sign-in, college selection, pending/rejected, student/VP routing, account display and logout screens now use the adapter when a Firebase mode is selected. Explicit preview mode remains separate and retains the sample journey.

`apps/mobile/src/services/firebase` contains the typed client, Auth/session adapter and profile repository. The native `@react-native-google-signin/google-signin` provider and web Firebase popup are connected to the existing sign-in screen. The Firebase Auth emulator was tested with an ephemeral email/password account for session-observer and logout transitions; this is not a Google provider test and does not test native AsyncStorage persistence. No native provider credential or Firebase/Google project IDs are configured here. Google account email verification is an authentication claim; it does not grant a college membership or approval status. College verification and membership must come from separate trusted review flows.

Expo's current Google authentication guide lists `react-native-nitro-google-signin` and `@react-native-google-signin/google-signin`; both use custom native code, config plugins and a development build, and do not work in Expo Go. This app uses `@react-native-google-signin/google-signin`. Before real device sign-in, register the Android application ID and iOS bundle ID with the Firebase development project, enable Google in Firebase Authentication, create the Web OAuth client ID (and iOS OAuth client/reversed URL scheme), add Android development signing SHA-1 fingerprints, then set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` and `EXPO_PUBLIC_GOOGLE_IOS_URL_SCHEME`. The package ID fields are intentionally not invented in this repository. The dynamic Expo config adds the iOS URL scheme plugin only when configured. A development build is required; Android Studio is deferred. No real Google sign-in claim is made from emulator preparation.

For the app to reach local emulators: use `127.0.0.1` for web on the same computer and iOS Simulator, `10.0.2.2` for an Android emulator, or the computer's LAN IPv4 address for a physical phone on the same network. Emulator authentication is not a real Google sign-in or college approval test.
