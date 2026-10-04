const { spawnSync } = require("node:child_process");
const path = require("node:path");

if (!process.env.CHROMIUM_PATH) {
  throw new Error(
    "Set CHROMIUM_PATH to installed Chrome for the browser journey.",
  );
}

const cwd = path.resolve(__dirname, "..");
const env = {
  ...process.env,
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
  const result = spawnSync(process.execPath, args, {
    cwd,
    env,
    stdio: "inherit",
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

// Firebase mode is compiled into the Metro export. Clear transforms first so a
// prior preview export cannot accidentally exercise a preview route instead.
run([
  path.join(cwd, "node_modules/expo/bin/cli"),
  "export",
  "--platform",
  "web",
  "--clear",
]);
run(["tests/web-auth-readiness.cjs"]);
