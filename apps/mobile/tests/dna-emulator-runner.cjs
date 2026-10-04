const { spawnSync } = require("node:child_process");
const path = require("node:path");
if (!process.env.CHROMIUM_PATH)
  throw new Error(
    "Set CHROMIUM_PATH to installed Chrome for the browser journey.",
  );
const cwd = path.resolve(__dirname, "..");
const env = {
  ...process.env,
  DEBUG: "",
  FUNCTIONS_DISCOVERY_TIMEOUT: "60000",
  EXPO_NO_DOTENV: "1",
  GCLOUD_PROJECT: "demo-vibecheck-local",
  FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
  FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
  EXPO_PUBLIC_FIREBASE_MODE: "emulator",
  EXPO_PUBLIC_FIREBASE_PROJECT_ID: "demo-vibecheck-local",
  EXPO_PUBLIC_FIREBASE_EMULATOR_HOST: "127.0.0.1",
  EXPO_PUBLIC_FIREBASE_API_KEY: "demo-local-api-key",
  EXPO_PUBLIC_FIREBASE_APP_ID: "1:000000000000:web:localdemo",
  EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN: "demo-vibecheck-local.firebaseapp.com",
  EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET: "demo-vibecheck-local.appspot.com",
  EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: "000000000000",
  EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID: "",
};
function run(args) {
  const r = spawnSync(process.execPath, args, { cwd, env, stdio: "inherit" });
  if (r.error) throw r.error;
  if (r.status !== 0) process.exit(r.status ?? 1);
}
// Mode changes must not reuse a Metro transform with preview constants inlined.
run([
  path.join(cwd, "node_modules/expo/bin/cli"),
  "export",
  "--platform",
  "web",
  "--clear",
]);
const tasks = [
  [
    "--test",
    "--test-concurrency=1",
    "../../backend/functions/test/dna-emulator.test.mjs",
  ],
  ["../../backend/functions/scripts/seed-dna-demo.cjs", "--reset-dna"],
  ["tests/dna-app-emulator.cjs"],
];
if (process.argv.includes("--reuse")) {
  console.log(
    "Reusing explicitly selected demo emulators on 9099/8080/5001. Only dedicated DNA fixtures are changed.",
  );
  tasks.forEach(run);
} else {
  const command = tasks.map((args) => `node ${args.join(" ")}`).join(" && ");
  run([
    path.join(cwd, "node_modules/firebase-tools/lib/bin/firebase.js"),
    "emulators:exec",
    "--log-verbosity",
    "QUIET",
    "--project",
    "demo-vibecheck-local",
    "--only",
    "auth,firestore,functions",
    command,
  ]);
}
