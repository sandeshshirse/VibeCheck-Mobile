export type PollStatus = "active" | "voted" | "closed";
export type Poll = {
  options: string[];
  multiple: boolean;
  closed: boolean;
  ends: number;
};
export function getPollStatus(
  poll: Poll,
  vote: string[] | null,
  now?: number,
): PollStatus;
export function togglePollOption(
  poll: Poll,
  selected: string[],
  option: string,
): string[];
export function canSubmitPollVote(
  poll: Poll,
  selected: string[],
  now?: number,
): boolean;
