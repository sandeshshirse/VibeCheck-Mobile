# Auth adapter — Firebase preparation

Keep remote SDK calls here, not inside screens. The app still uses local preview state; do not silently point it at any real Firebase project or upload preview profiles/ID images.

The Firebase JavaScript SDK and typed adapter are present. The adapter:

- requires an explicit `EXPO_PUBLIC_FIREBASE_MODE=emulator|development`;
- refuses startup if the selected mode's required configuration is missing;
- connects Auth and Firestore to configured emulator host/ports in emulator mode;
- requires a complete Firebase client config in development mode and never falls back to it from emulator mode;
- uses `initializeAuth` with `getReactNativePersistence(AsyncStorage)` on native and browser persistence on web;
- exposes typed session state, a cancellable `onAuthStateChanged` subscription, provider-credential sign-in and `signOut`;
- reports setup/network/permission errors without logging tokens or private fields.

Google sign-in supplies an identity token to Firebase Auth. Do not treat its email verification claim as college email verification or approved college membership. Membership records are server-issued. Expo's current Google guide requires a development build for both supported native Google sign-in integrations; Expo Go is not a supported validation target for that native flow.

The SDK adapter and typed repository live in `src/services/firebase`. Auth state uses Firebase's React Native persistence adapter, and each auth/profile/membership listener returns its unsubscribe callback. The existing sign-in screen now uses Firebase's browser Google popup or the native Google SDK, with cancellation/loading/error handling. The authenticated route gate restores session state and routes through college selection and server-issued membership status; sample onboarding remains available only in explicit preview mode. Local Auth emulator session/logout and Firestore rules suites pass, but do not test a real Google account, native persistence on a device, or college application creation. Read `docs/architecture/API_CONTRACTS.md` and `docs/security/SECURITY.md` before expanding onboarding.

## Development project handoff

The supplied Firebase development project ID is `vibecheck-dev-1404`. It is recorded as a handoff value only: the app is still in explicit preview mode, no cloud config has been added, and no production or real development endpoint was contacted. Emulator scripts and `.firebaserc` remain pinned to `demo-vibecheck-local`.

When authorized project configuration is available, set `EXPO_PUBLIC_FIREBASE_MODE=development`, the project ID, Firebase web app `API_KEY`, `APP_ID`, `AUTH_DOMAIN`, `MESSAGING_SENDER_ID` and optional `STORAGE_BUCKET`, plus `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`. Enable Google as an Auth provider. For Android, configure the app application ID and signing SHA-1 in Firebase/OAuth; for iOS, configure the bundle ID and reversed Google URL scheme. Then build and install the native development build. Native Google sign-in requires a development build and does not run in Expo Go. Test with a real Google account separately from emulator session tests. Google email verification does not establish college email verification or membership approval. Native phone verification remains unconfigured.
