const assert = require("node:assert/strict");

const project = "demo-vibecheck-local";
const base = `http://127.0.0.1:5001/${project}/us-central1`;
const collegeId = "demo-campus";

async function signIn(email) {
  const response = await fetch(
    "http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-local-api-key",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        password: "VibeCheckLocal-2026!",
        returnSecureToken: true,
      }),
    },
  );

  const result = await response.json();
  if (!response.ok || !result.idToken) {
    throw new Error(
      "Synthetic sign-in failed. Confirm emulators and seeded accounts are ready.",
    );
  }

  return { token: result.idToken, uid: result.localId };
}

async function call(name, data, token) {
  const response = await fetch(`${base}/${name}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({ data }),
  });

  return response.json();
}

function checkPublicFields(student) {
  assert.deepEqual(
    Object.keys(student).sort(),
    ["uid", "username", "displayName", "bio", "avatar"].sort(),
    "Directory must return only allowlisted public fields",
  );
}

async function main() {
  const anonymous = await call("listDiscoverStudents", { collegeId });
  assert.equal(anonymous.error?.status, "UNAUTHENTICATED");
  console.log("PASS: signed-out access denied");

  const vp = await signIn("vp@demo.vibecheck.test");
  const deniedVP = await call(
    "listDiscoverStudents",
    { collegeId },
    vp.token,
  );
  assert.equal(deniedVP.error?.status, "PERMISSION_DENIED");
  console.log("PASS: VP access denied");

  const student = await signIn("student@demo.vibecheck.test");
  const page = await call(
    "listDiscoverStudents",
    { collegeId },
    student.token,
  );

  assert.ok(
    page.result,
    `Student directory failed: ${page.error?.status || "unknown"}. Complete student onboarding first.`,
  );
  assert.ok(Array.isArray(page.result.students));
  assert.ok(page.result.students.length <= 20);
  assert.ok(
    page.result.nextCursor === null ||
      typeof page.result.nextCursor === "string",
  );

  for (const person of page.result.students) {
    checkPublicFields(person);
    assert.notEqual(person.uid, student.uid);
  }
  console.log("PASS: approved student directory and public field allowlist");

  const invalid = await call(
    "listDiscoverStudents",
    { collegeId, cursor: "invalid/path" },
    student.token,
  );
  assert.equal(invalid.error?.status, "INVALID_ARGUMENT");
  console.log("PASS: invalid cursor rejected");

  if (page.result.students.length) {
    const target = page.result.students[0];
    const detail = await call(
      "getDiscoverStudent",
      { collegeId, studentUid: target.uid },
      student.token,
    );
    assert.ok(detail.result?.student);
    checkPublicFields(detail.result.student);
    assert.equal(detail.result.student.uid, target.uid);
    console.log("PASS: listed student detail loads");
  } else {
    console.log(
      "PENDING: another approved student must complete onboarding to test profile details.",
    );
  }

  console.log("Smoke checks finished. No database records were written.");
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});