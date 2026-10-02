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

The SDK adapter and typed repository live in `src/services/firebase`. Auth state uses Firebase's React Native persistence adapter, and each auth/profile/membership listener returns its unsubscribe callback. Google credential exchange accepts an ID token; it does not implement the native provider UI or configure a real project. The UI remains in preview mode until a separate onboarding integration is tested. Firestore allow/deny rules tests are authored but blocked because the emulator artifact download stalled before startup. Read `docs/architecture/API_CONTRACTS.md` and `docs/security/SECURITY.md` before wiring screens.
