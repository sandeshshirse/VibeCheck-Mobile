# Mobile browser readiness

The web app is the existing Expo `apps/mobile` project. This milestone is local
browser preparation, not a deployment, a PWA release or device verification.

## Local Windows preview

Use the supported installed Node LTS and keep the locked SDK/dependencies.
In PowerShell at `apps/mobile`:

```powershell
$env:PATH = 'C:\nvm4w\nodejs;' + $env:PATH
$env:EXPO_NO_DOTENV = '1'
$env:EXPO_PUBLIC_FIREBASE_MODE = 'preview'
npm run export:web -- --clear
npm run preview:web
```

Open `http://127.0.0.1:8098`. Preview is local sample UI, never authentication,
membership approval, private cloud uploads, live messages or delivered notifications.
Always export with `--clear` when switching modes: cached transforms can retain
the previous environment. No `.env.local` or development configuration is changed.

For a phone on the same trusted LAN, stop only this preview server and run:

```powershell
$env:HOST = '0.0.0.0'
npm run preview:web
```

Use `http://<computer-LAN-IPv4>:8098` on the phone. Allow Node through Windows
Firewall on the private network if required. This HTTP preview does not prove
secure-context camera, OAuth or notification support. Never use real ID photos.
Do not expose emulator ports or this local server to the internet.

The server supports SPA page fallback for direct links/refresh, serves only `dist`,
does not cache test bundles, and returns 404 for missing assets. Plain Python
`http.server` cannot refresh these pathname routes. A future host must independently
configure equivalent page rewrites without rewriting missing assets.

## Navigation and shared browser behavior

- Canonical URLs include `/student/home`, `/student/discover`, `/student/tribes`,
  `/student/chats`, `/student/profile` and owned detail paths, for example
  `/student/profile/category?id=future` and `/student/profile/settings`.
- Only IDs and numeric prompt indices enter URLs. Answers, drafts, identity,
  approval flags and account selection never hydrate from query parameters.
- The existing auth/membership/setup gate restricts the linking configuration.
  Protected links cannot open student tabs when signed out, pending, rejected,
  loading, errored, incomplete or a VP. Loading does not consume a requested URL.
  Signed-out/unauthorized links return to the current permitted root; there is no
  cross-account return-route persistence. Logout clears providers/history as before.
- Browser Back/Forward follows React Navigation history; direct details include
  their owning-tab root for in-app Back. Five labels/icons/order remain unchanged.
  Native linking behavior is unchanged: the new adapter is web-only.
- Shared viewport handling follows `visualViewport` for browser chrome/keyboard
  changes. Focused inputs scroll into view; tabs hide on detected keyboard shrink.
  This detection is a browser heuristic, not proof of Android/iOS keyboard behavior.
- Text inputs use at least 16px on web to avoid typical iOS focus zoom. Shared
  actions have a 44px minimum target; long labels/headings wrap. Safe-area tab
  padding and existing cream/yellow/purple, doodles and reduced motion remain.
- Sheets retain focus trapping/Escape and close on browser history navigation.
  Unsaved in-memory forms are not silently written by Back or refresh.

## Image selection boundaries

The shared browser adapter opens a native file chooser synchronously from a user
click/touch, validates JPEG/PNG/WebP and the 5 MB limit before reading, checks
decodability, provides cancellation/retry, and removes temporary chooser nodes.
HEIC/HEIF must be converted for web. Public logo tools retain their smaller limits.
Native library selection continues through the locked Expo ImagePicker.

Student browser camera capture shows the existing choose-image guidance. Emulator
onboarding only accepts synthetic fixtures. Development onboarding remains unavailable;
choosing an image never uploads it or grants membership. Connected profiles still
persist preset avatars, not arbitrary photos. Browser image previews are not
private storage or permission verification.

## Readiness checklist

- [ ] Automated narrow/touch browser layout, tab geometry, forms and scroll checks
- [ ] Browser Back/Forward, direct links, detail refresh and hidden quiz tabs
- [ ] Synthetic image choice, unsupported/corrupt image, cancellation and Retry
- [ ] Auth/membership URL guard regression checks
- [ ] Typecheck, fresh web export and relevant regressions
- [ ] Android Chrome and iPhone Safari on real phones, keyboard/browser chrome,
  rotation, safe areas, larger text, scrolling and picker cancellation
- [ ] Native phone verification and native session persistence

## Remaining integration/release work

| Area | Pending work; web export alone is insufficient |
| --- | --- |
| Google sign-in | Verify Firebase provider and authorized web origins, OAuth consent/client configuration and real-account browser popup/cancellation. Test mobile popup restrictions and decide/test redirect handling if needed. Native SDK/development-build verification remains separate. |
| Private uploads | Configure private Storage permissions, authenticated upload service, supported formats/limits, review authorization, retention/deletion and failure recovery before real IDs. No real upload exists here. |
| Notifications | Select and implement opt-in delivery, permission states, secure origin/service worker where applicable, device/browser support and revocation. Existing settings/sample UI does not deliver notifications. |
| Hosting | Choose an authorized HTTPS host, SPA rewrites, security/cache headers, OAuth origins, environment separation, monitoring and release tests. No hosting/deployment or billing activation is performed. |
| Cloud profiles/onboarding | Trusted services and reviewed local rules need a separately authorized rollout and cloud integration tests. Local emulator results are not cloud verification. |

Official implementation references: [React Navigation web support](https://reactnavigation.org/docs/web-support/)
and [Expo ImagePicker](https://docs.expo.dev/versions/latest/sdk/imagepicker/).

## Automated checks

```powershell
npm run typecheck
npm run test:navigation
npm run test:auth-routing
npm run test:firebase-config
npm run test:dna-catalogue
node tests/web-linking.cjs
$env:CHROMIUM_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
npm run test:web-readiness
npm run test:web-auth-readiness
```

`test:web-readiness` requires the fresh **preview** export above. The auth
runner explicitly rebuilds an **emulator** export and requires existing local
Auth/Firestore/Functions emulators pinned to `demo-vibecheck-local`; it does not
seed accounts or write remote data. Re-export preview before manual preview use.
Actual results are recorded in STATUS.md and the QA reports only after the entire
check passes.
