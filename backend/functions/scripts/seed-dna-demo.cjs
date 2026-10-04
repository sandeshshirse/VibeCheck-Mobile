const { initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");
const { getFirestore } = require("firebase-admin/firestore");
if (
  process.env.GCLOUD_PROJECT !== "demo-vibecheck-local" ||
  process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080" ||
  process.env.FIREBASE_AUTH_EMULATOR_HOST !== "127.0.0.1:9099"
)
  throw new Error("Refusing DNA fixtures outside the local demo emulators.");
initializeApp({ projectId: "demo-vibecheck-local" });
const db = getFirestore(),
  auth = getAuth(),
  collegeId = "dna-demo-campus";
const password = "SyntheticDNA-2026!";
async function call(name, token, data) {
  const r = await fetch(
    `http://127.0.0.1:5001/demo-vibecheck-local/us-central1/${name}`,
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ data }),
      signal: AbortSignal.timeout(90000),
    },
  );
  const b = await r.json();
  if (b.error || !r.ok)
    throw new Error(
      `Synthetic preparation failed: ${name} (${b.error?.status || r.status})`,
    );
  return b.result;
}
async function main() {
  await db.doc(`collegeDirectory/${collegeId}`).set({
    name: "Synthetic DNA Demo Campus",
    label: "DNA DEMO CAMPUS",
    city: "Local emulator",
    emailDomain: "demo.vibecheck.test",
    active: true,
  });
  for (const label of ["student", "other", "vp"]) {
    const email = `dna-${label}@demo.vibecheck.test`;
    let user;
    try {
      user = await auth.getUserByEmail(email);
      await auth.updateUser(user.uid, { password });
    } catch (e) {
      if (e.code !== "auth/user-not-found") throw e;
      user = await auth.createUser({
        uid: `dna-demo-${label}`,
        email,
        password,
      });
    }
    await db.doc(`colleges/${collegeId}/members/${user.uid}`).set({
      uid: user.uid,
      collegeId,
      status: "approved",
      role: label === "vp" ? "vp" : "student",
    });
    if (process.argv.includes("--reset-dna")) {
      await db.doc(`colleges/${collegeId}/privateDNA/${user.uid}`).delete();
      await db.doc(`colleges/${collegeId}/dnaHighlights/${user.uid}`).delete();
      await db.recursiveDelete(
        db.doc(`colleges/${collegeId}/sharedDNA/${user.uid}`),
      );
    }
    if (label === "vp") continue;
    const login = await fetch(
      "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email, password, returnSecureToken: true }),
      },
    );
    const token = (await login.json()).idToken;
    if (!token) throw new Error("Synthetic authentication failed.");
    await call("saveStudentProfile", token, {
      collegeId,
      username: `dna${label}fixture`,
      displayName: `Synthetic DNA ${label}`,
      bio: "Synthetic local DNA testing only",
      avatar: 2,
    });
    const intro = require("../src/intro-vibe.json");
    let saved = (
      await db.doc(`colleges/${collegeId}/studentOnboarding/${user.uid}`).get()
    ).data();
    if (!saved.introComplete) {
      for (let i = saved.answers.length; i < 6; i++) {
        await call("saveIntroVibeAnswer", token, {
          collegeId,
          version: intro.version,
          questionId: intro.questions[i].id,
          optionId: intro.questions[i].options[0].id,
          expectedRevision: saved.revision++,
        });
      }
      await call("completeIntroVibe", token, {
        collegeId,
        version: intro.version,
      });
    }
  }
  console.log(
    "Synthetic DNA demo ready on demo-vibecheck-local. Student/other intro completed through trusted callables; fixture memberships issued by local Admin SDK only. No cloud data or real IDs.",
  );
}
main().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
