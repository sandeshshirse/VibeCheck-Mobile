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

## Android EAS and Firebase setup

Expo config previously had no Android package name. The proposed **development-only** package is `com.vibecheck.app.dev` in `app.json`. Check and accept that exact value before Firebase registration; Android package IDs are case-sensitive and Firebase does not let an app's package be renamed after registration. No `extra.eas.projectId` exists yet, so the Expo project is not linked to an EAS account/project. `eas.json` now contains an internal development APK profile; `expo-dev-client` is installed at the SDK-compatible version. Android Studio is not required for EAS cloud builds and remains deferred.

After an Expo account/project is selected, run `eas login` and `eas init` from `apps/mobile`. This links the app and writes the real `extra.eas.projectId`; do not invent that ID. Run `eas build --platform android --profile development` when ready. The profile uses `developmentClient: true`, internal distribution and `android.buildType: apk`, so the artifact can be installed directly on an Android device. Expo documents both the development-client profile and APK output requirements in its [EAS build profile guide](https://docs.expo.dev/build/eas-json/) and [Android APK guide](https://docs.expo.dev/build-reference/apk/).

Before the first build, `eas credentials -p android` can set up the development profile's EAS-managed Android keystore. Keep it on EAS. Its certificate fingerprint is available in the Expo project **Credentials** page. If needed, download credentials privately outside the repository and use `keytool -list -v -keystore <path-to-keystore> -alias <keyAlias>` to read the `SHA1` value; never commit the keystore or `credentials.json`.

### Firebase Android registration and signing SHA-1

1. In Firebase Console, open project `vibecheck-dev-1404`, choose **Add app > Android**, and enter `com.vibecheck.app.dev` exactly. Use a nickname such as `VibeCheck Dev Android`.
2. Create/select the EAS development keystore as described above. In the EAS project dashboard open **Project settings > Credentials > Android > Application Identifiers > com.vibecheck.app.dev** and copy the Android Keystore **SHA-1 Certificate Fingerprint**. Expo also exposes Android credentials through `eas credentials -p android`; select the development profile. If using a privately downloaded keystore, `keytool -list -v -keystore <path-to-keystore> -alias <keyAlias>` prints its `SHA1` digest. Keep the keystore and `credentials.json` outside Git and do not send their private contents.
3. In Firebase Console **Project settings > General > Your apps > VibeCheck Dev Android**, add that SHA-1 under **SHA certificate fingerprints**. If EAS signing credentials are regenerated, add the new fingerprint before testing that build. Firebase requires SHA-1 for Google sign-in on Android; its [Android Google Auth setup](https://firebase.google.com/docs/auth/android/google-signin) describes app registration, SHA-1 and provider enablement.
4. In **Authentication > Sign-in method > Google**, enable Google and set the support email. Save the provider settings.
5. Download the resulting `google-services.json`. Keep it out of source control: `.gitignore` and `.easignore` exclude it. In the linked Expo project's **Project settings > Environment variables**, add a `development` environment variable named `GOOGLE_SERVICES_JSON`, choose **File** type and **Secret** visibility, and upload the JSON. `app.config.js` consumes the EAS-provided temporary file path for `android.googleServicesFile`. Expo documents this [secret file-variable pattern](https://docs.expo.dev/eas/environment-variables/manage/).

### Firebase Web config and OAuth Web client

The Expo app uses the Firebase JavaScript SDK for Auth/Firestore and the native Google SDK to obtain an ID token. Add (or select) a **Web app** under Firebase Console **Project settings > General > Your apps** and set these project environment variables in the EAS `development` environment as **Plain text**: `EXPO_PUBLIC_FIREBASE_MODE=development`, `EXPO_PUBLIC_FIREBASE_PROJECT_ID=vibecheck-dev-1404`, `EXPO_PUBLIC_FIREBASE_API_KEY`, `EXPO_PUBLIC_FIREBASE_APP_ID`, `EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN`, `EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`, and `EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET` if supplied by Firebase. Add `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` using the **Web application** OAuth 2.0 client ID for this same Google/Firebase project. Obtain/create it in Google Cloud Console **APIs & Services > Credentials** and configure the consent screen/support details. These `EXPO_PUBLIC_` values are embedded in the client and are public configuration, not secrets. Do not put a Google client secret or service-account key in the app.

The `.env.example` file is included in the EAS archive as a blank template; local `.env`/`.env.local`, keystores, `credentials.json`, private-key files, service-account files and `google-services.json` are excluded. EAS environment values and the file-type variable are provided to the cloud build separately. `app.config.js` consumes the EAS-provided temporary file path for `android.googleServicesFile`. Build config inputs (`app.json`, `app.config.js`, `eas.json`, `package.json`, `package-lock.json`, `src/` and `assets/`) are not excluded. The `.easignore` rules are covered by `npm run test:eas-config`. EAS CLI archive inspection remains pending because EAS CLI is not installed and this repository is not linked to an EAS project.

After configuration, rebuild the development APK and test real Google sign-in on device. Native Google sign-in requires a development build, not Expo Go. Emulator sign-in does not count as real provider verification. Google email verification does not establish college email verification or membership approval. Native phone verification remains unconfigured.
