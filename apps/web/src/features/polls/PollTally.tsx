import type { PollView } from "@waifu-picker/contracts";

import { hasStatus } from "./status";

interface Props {
  poll: PollView;
  votedFor: string | null;
  voteError: unknown;
  voteFailed: boolean;
}

export function PollTally({ poll, votedFor, voteError, voteFailed }: Props) {
  return (
    <>
      <div className="panel space-y-1 p-5">
        <p data-testid="total" className="text-3xl font-bold tabular-nums">
          {poll.total} {poll.total === 1 ? "vote" : "votes"}
        </p>
        {votedFor !== null ? (
          <p className="text-muted">You voted for {votedFor}</p>
        ) : (
          <p className="text-muted">
            {poll.kind === "team"
              ? "Pick one team. One vote each."
              : "Pick one agent. One vote each."}
          </p>
        )}
      </div>
      {hasStatus(voteError, 409) && (
        <p role="alert" className="text-danger">
          You already voted in this poll
        </p>
      )}
      {voteFailed && !hasStatus(voteError, 409) && (
        <p role="alert" className="text-danger">
          Your vote did not go through. Try again.
        </p>
      )}
    </>
  );
}
