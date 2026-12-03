import type { PollView } from "@waifu-picker/contracts";
import type { Agent } from "@waifu-picker/zzz";
import { Link } from "react-router";

interface Props {
  poll: PollView;
  agents: Agent[] | undefined;
  voting: boolean;
  onVote: (agentId: string) => void;
}

export function PollOptions({ poll, agents, voting, onVote }: Props) {
  const leader = Math.max(0, ...poll.options.map((o) => poll.votes[o] ?? 0));

  return (
    <section className="panel space-y-1 p-2 sm:p-3">
      <ul>
        {poll.options.map((agentId) => {
          const agent = agents?.find((a) => a.id === agentId);
          const name = agent?.name ?? agentId;
          const count = poll.votes[agentId] ?? 0;
          const share = poll.total > 0 ? (count / poll.total) * 100 : 0;
          const mine = poll.myVote === agentId;
          const leading = count > 0 && count === leader;
          return (
            <li
              key={agentId}
              className={`flex items-center gap-3 rounded-xl p-3 sm:gap-4 ${
                mine ? "bg-primary/10 ring-primary/50 ring-1" : ""
              }`}
            >
              <Link
                to={`/agents/${agent?.slug ?? agentId}`}
                className="shrink-0"
              >
                <img
                  src={agent?.iconUrl}
                  alt={name}
                  className="h-14 w-14 rounded-full"
                />
              </Link>
              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-semibold">
                    {name}
                    {mine && (
                      <span className="text-primary ml-2 text-xs font-semibold">
                        Your vote
                      </span>
                    )}
                  </span>
                  <span className="text-muted shrink-0 text-sm tabular-nums">
                    <span
                      data-testid={`votes-${agentId}`}
                      className="text-fg font-semibold"
                    >
                      {count}
                    </span>{" "}
                    ({Math.round(share)}%)
                  </span>
                </div>
                <div className="bg-raised h-2.5 overflow-hidden rounded-full">
                  <div
                    className={`h-full rounded-full transition-[width] duration-500 ${
                      leading ? "bg-primary" : "bg-muted"
                    }`}
                    style={{ width: `${share}%` }}
                  />
                </div>
              </div>
              {poll.myVote === null && (
                <button
                  type="button"
                  disabled={voting}
                  onClick={() => onVote(agentId)}
                  className="btn btn-primary shrink-0"
                >
                  Vote
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
