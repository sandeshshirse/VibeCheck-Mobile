# Local app onboarding demonstration

This journey uses the existing Expo screens with Auth, Firestore and Functions on **demo-vibecheck-local**. No Firebase account configuration, deployment or billing is required. Keep the ignored development `.env.local` intact: the commands below override it for this terminal only. Close this terminal when returning to development mode. Preview approvals cannot issue membership or open the authenticated student app.

## Requirements

Run commands in PowerShell. Node must satisfy the locked mobile package engines; Node 24.13.0 and Temurin JDK 25.0.2 were used here. The Functions deployment runtime stays Node 22; the emulator warns when it uses host Node 24. Run `node --version` and `java -version` first. If Java is installed but missing from PATH, set its actual installed directory, for example:

```powershell
$env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-25.0.2.10-hotspot'
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
```

Dependencies are already locked. On a fresh checkout run `npm ci --prefix apps/mobile` and `npm ci --prefix backend/functions`. Browser verification also needs Python and installed Chrome, or Playwright Chromium (`npx playwright install chromium` from `apps/mobile`). Do not run two emulator suites simultaneously; both use ports 9099, 8080 and 5001.

## Terminal 1: start the demo backend

```powershell
Set-Location 'D:\Hackthon\vibecheck\VibeCheck_Development_Handoff\VibeCheck'
$env:DEBUG = ''
$env:FUNCTIONS_DISCOVERY_TIMEOUT = '60000'
node apps/mobile/node_modules/firebase-tools/lib/bin/firebase.js emulators:start --project demo-vibecheck-local --only auth,firestore,functions
```

Wait until all three emulators and all six callables are ready. Keep this terminal open. The first call to each function starts a separate worker and can take tens of seconds on this workstation; later requests are much faster. A timeout shows Retry instead of granting access. Inspect the Functions emulator log if it continues after startup.

## Terminal 2: seed synthetic accounts

```powershell
Set-Location 'D:\Hackthon\vibecheck\VibeCheck_Development_Handoff\VibeCheck'
$env:GCLOUD_PROJECT = 'demo-vibecheck-local'
$env:FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099'
$env:FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080'
node backend/functions/scripts/seed-local-onboarding.cjs
```

The script refuses another project or missing emulator addresses. It seeds a trusted synthetic directory entry, a synthetic college-email proof for the student, and the designated test VP's server-owned membership. It never approves the student. For a fresh demonstration stop and restart the emulators without importing data, then reseed. App refresh/restart retains membership status while the backend is running; stopping these disposable emulators discards their data.

| Account | Email | Emulator-only password |
| --- | --- | --- |
| Student | `student@demo.vibecheck.test` | `VibeCheckLocal-2026!` |
| Authorized college VP | `vp@demo.vibecheck.test` | `VibeCheckLocal-2026!` |

These accounts are synthetic fixtures. The seeded email proof is not an implemented email verification service. Real IDs are not captured or uploaded.

## Terminal 3: run the app

```powershell
Set-Location 'D:\Hackthon\vibecheck\VibeCheck_Development_Handoff\VibeCheck\apps\mobile'
. ./scripts/local-onboarding-env.ps1
npm run web -- --clear
```

Use a normal browser window for the student and a private window for the VP so Firebase sessions are independent. Use the **LOCAL EMULATOR TEST ACCOUNTS** controls, not Google sign-in.

If Windows blocks the helper script, run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` in that terminal and dot-source it again. This changes only that PowerShell process.

1. Sign in as the student. Choose **DEMO CAMPUS**, select **Use fictional synthetic ID fixture**, then **Review ID & details**.
2. Enter fictional name `Synthetic Student`, phone `9000000123`, student number `DEMO-001`, and course `Computer Science`. Allow review and submit. The existing screen shows server-issued **PENDING APPROVAL**. Reload to confirm the status persists.
3. In the private window sign in as the VP, choose **DEMO CAMPUS**, and open **Review college applications**. The real local queue contains the submitted student.
4. Enter `Synthetic details need correction.` and reject. The student's membership listener opens **MEMBERSHIP NOT APPROVED** and shows the reason. Reload, choose **Correct details and resubmit**, re-enter fictional fields, and resubmit.
5. Refresh the VP queue and approve. The student's membership listener opens the five student tabs, without a preview approval or manual access switch.
6. Return to the VP dashboard and sign out. Sign into the student account in that window; choose the same college. Its own approved membership opens student tabs. The prior VP screen, draft, queue and navigation history are cleared.

## Phone on the same private Wi-Fi

Use the existing installed Expo development client. No APK rebuild is requested here. Close other Metro instances. Stop Terminal 1 and restart with the explicit LAN config:

```powershell
Set-Location 'D:\Hackthon\vibecheck\VibeCheck_Development_Handoff\VibeCheck'
$env:DEBUG = ''
$env:FUNCTIONS_DISCOVERY_TIMEOUT = '60000'
node apps/mobile/node_modules/firebase-tools/lib/bin/firebase.js emulators:start --config firebase.emulators.lan.json --project demo-vibecheck-local --only auth,firestore,functions
```

Reseed using Terminal 2. Run `ipconfig` and find the PC's Wi-Fi IPv4 address (for example `192.168.1.42`). In Terminal 3:

```powershell
Set-Location 'D:\Hackthon\vibecheck\VibeCheck_Development_Handoff\VibeCheck\apps\mobile'
. ./scripts/local-onboarding-env.ps1 -EmulatorHost '192.168.1.42'
npm start -- --dev-client --lan --clear
```

Replace the example with your actual Wi-Fi address. Scan Metro's development-client QR code. A physical phone must use the PC's address, not `localhost`, `127.0.0.1` or Android emulator's `10.0.2.2`. Use phone for the student and browser private window for the VP. In the browser terminal use the default `127.0.0.1` helper and a separate Metro port if needed: `npm run web -- --port 8082 --clear`.

Allow Node/Java inbound connections on Windows **Private** networks for TCP 8080, 9099, 5001 and Metro 8081 (8082 for that optional browser instance). Keep the devices on the same private network without Wi-Fi client isolation or a VPN blocking LAN traffic. The optional LAN config binds only these local emulators to all interfaces; normal `firebase.json` remains loopback. Native connectivity, session persistence and real Google sign-in still require an actual phone test.

## Automated complete journey

Stop Terminal 1 first. The runner builds a fresh emulator-configured web export, starts all three demo emulators, seeds only synthetic fixtures, runs the actual screens in two browser sessions, and stops the emulators.

```powershell
Set-Location 'D:\Hackthon\vibecheck\VibeCheck_Development_Handoff\VibeCheck\apps\mobile'
$env:CHROMIUM_PATH = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
npm run test:onboarding-app-emulator
```

For Playwright Chromium instead of Chrome set `$env:CHROMIUM_PATH = node -p "require('@playwright/test').chromium.executablePath()"`. The test checks submission/pending, persistence after reload, interrupted queue/retry, reject/reload/reason, resubmit, approval via listener, and logout/account switching with cleared app storage.

Reference: [Firebase emulator configuration](https://firebase.google.com/docs/emulator-suite/install_and_configure) and [local Functions testing](https://firebase.google.com/docs/functions/local-emulator). All commands intentionally specify the demo project.
