function getPollStatus(poll, vote, now = Date.now()) {
  if (poll.closed || (poll.ends > 0 && poll.ends <= now)) return "closed";
  if (Array.isArray(vote) && vote.length > 0) return "voted";
  return "active";
}

function togglePollOption(poll, selected, option) {
  if (!poll.options.includes(option)) return selected;
  if (!poll.multiple) return [option];
  return selected.includes(option)
    ? selected.filter((item) => item !== option)
    : [...selected, option];
}

function canSubmitPollVote(poll, selected, now = Date.now()) {
  return (
    getPollStatus(poll, null, now) === "active" &&
    selected.length > 0 &&
    selected.every((item) => poll.options.includes(item))
  );
}

module.exports = { getPollStatus, togglePollOption, canSubmitPollVote };
