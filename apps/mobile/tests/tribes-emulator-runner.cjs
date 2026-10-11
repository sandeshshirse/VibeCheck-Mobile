const { spawnSync } = require("node:child_process");
const path = require("node:path");

const project = "demo-vibecheck-local";
const cwd = path.resolve(__dirname, "..");
const env = {
  ...process.env,
  GCLOUD_PROJECT: project,
  FIRESTORE_EMULATOR_HOST: "127.0.0.1:8080",
  FIREBASE_AUTH_EMULATOR_HOST: "127.0.0.1:9099",
};

async function verifyDemoEmulators() {
  let hub;
  try {
    const response = await fetch("http://127.0.0.1:4400/emulators", {
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`hub HTTP ${response.status}`);
    hub = await response.json();
  } catch (error) {
    throw new Error(
      `Start Auth, Firestore and Functions for ${project} before running this suite. Local emulator hub 127.0.0.1:4400 is unavailable (${error.message}).`,
    );
  }
  for (const name of ["auth", "firestore", "functions"]) {
    if (!hub[name]) throw new Error(`The local emulator hub does not list ${name}.`);
  }

  let probe;
  try {
    probe = await fetch(
      `http://127.0.0.1:5001/${project}/us-central1/listTribes`,
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ data: { collegeId: "tribe-runner-probe" } }),
        signal: AbortSignal.timeout(7000),
      },
    );
  } catch (error) {
    throw new Error(`The demo Functions callable endpoint is unavailable (${error.message}).`);
  }
  // A callable is loaded only if the configured demo route responds with the
  // expected unauthenticated rejection. The alternate-project path is never
  // used by the tests.
  if (probe.status !== 401) {
    throw new Error(
      `Expected the demo listTribes callable to reject an unauthenticated probe with HTTP 401; received ${probe.status}.`,
    );
  }
  console.log(`Verified Auth, Firestore and listTribes on ${project}; reusing existing emulator processes.`);
}

verifyDemoEmulators().then(() => {
  const result = spawnSync(
    process.execPath,
    [
      "--test",
      "--experimental-test-isolation=none",
      "../../backend/functions/test/tribes-emulator.test.mjs",
    ],
    { cwd, env, stdio: "inherit" },
  );
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}).catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
