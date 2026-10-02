# Start here

1. Extract the ZIP and open the **VibeCheck** root folder in VS Code.
2. Read STATUS.md to distinguish local UI from backend work.
3. Install a Node version compatible with the preserved Expo SDK. The old guide requests Node 22.13+. Codex must verify actual dependency compatibility with `npx expo-doctor` before changing versions.
4. In a terminal at the root:
   ```sh
   npm run setup:mobile
   npm run typecheck
   npm run web
   ```
5. To inspect the included browser build without npm, run:
   ```sh
   python -m http.server 8081 --directory previews/web
   ```
   Open http://localhost:8081. Do not open its index.html using file://.
6. Open the Codex panel, paste CODEX_HANDOFF.md and ask it to start Milestone 0.

For a phone, Codex first checks the SDK and prepares an Expo development build. Android needs a chosen package ID and signing configuration; iOS needs a bundle ID and an appropriate signing/distribution route. No native build was signed or device-tested in this packaging task.

Accounts are added when needed: GitHub for code; Expo for cloud builds; Firebase development project for Auth/Firestore/Storage/Functions. Keep production separate. Never paste private server credentials into frontend environment variables.

Preserved browser tests use Python and Playwright Chromium. Before running them, export the browser build, install Playwright Chromium using `npx playwright install chromium` inside apps/mobile, and run the chosen test script there. Existing QA seed JSON and logo fixtures are included; test outputs are historical unless re-run.
