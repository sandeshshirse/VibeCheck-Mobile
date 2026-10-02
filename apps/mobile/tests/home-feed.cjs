const assert = require("node:assert/strict");
const test = require("node:test");
const {
  canSubmitPollVote,
  getPollStatus,
  togglePollOption,
} = require("../src/features/college-home/data/pollModel.cjs");

const active = {
  options: ["Study session", "Movie night", "Campus walk"],
  multiple: false,
  closed: false,
  ends: 500,
};

test("active local poll selection enables a demo vote without saving it", () => {
  assert.equal(getPollStatus(active, null, 100), "active");
  assert.deepEqual(togglePollOption(active, [], "Movie night"), [
    "Movie night",
  ]);
  assert.equal(canSubmitPollVote(active, [], 100), false);
  assert.equal(canSubmitPollVote(active, ["Movie night"], 100), true);
  assert.equal(canSubmitPollVote(active, ["not an answer"], 100), false);
});

test("single choice replaces selection and multiple choice toggles it", () => {
  assert.deepEqual(togglePollOption(active, ["Study session"], "Movie night"), [
    "Movie night",
  ]);
  const multi = { ...active, multiple: true };
  assert.deepEqual(togglePollOption(multi, ["Study session"], "Movie night"), [
    "Study session",
    "Movie night",
  ]);
  assert.deepEqual(
    togglePollOption(multi, ["Study session", "Movie night"], "Study session"),
    ["Movie night"],
  );
});

test("voted and closed polls expose results state and reject further votes", () => {
  assert.equal(getPollStatus(active, ["Movie night"], 100), "voted");
  assert.equal(getPollStatus(active, null, 500), "closed");
  assert.equal(
    getPollStatus({ ...active, closed: true }, ["Movie night"], 100),
    "closed",
  );
  assert.equal(
    canSubmitPollVote({ ...active, closed: true }, ["Movie night"], 100),
    false,
  );
  assert.equal(canSubmitPollVote(active, ["Movie night"], 500), false);
});
