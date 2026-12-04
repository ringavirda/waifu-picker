import type { PollSummary } from "@waifu-picker/contracts";
import type { Agent } from "@waifu-picker/zzz";
import { Link } from "react-router";

import { TeamPortraits } from "../teams/TeamPortraits";

const shownIcons = 5;
const shownTeams = 2;

export function PollCard({
  poll,
  agents,
}: {
  poll: PollSummary;
  agents: ReadonlyMap<string, Agent>;
}) {
  const team = poll.kind === "team";
  const extra = poll.options.length - (team ? shownTeams : shownIcons);
  return (
    <Link
      to={`/polls/${poll.id}`}
      className="panel text-fg hover:border-muted flex h-full flex-col gap-4 p-5 transition hover:-translate-y-0.5 hover:no-underline"
    >
      <div className="space-y-1">
        <p className="text-lg leading-snug font-semibold wrap-anywhere">
          {poll.title}
        </p>
        <p className="text-muted text-sm">
          by {poll.author.name} on{" "}
          {new Date(poll.createdAt).toLocaleDateString()}
        </p>
      </div>
      <div className="mt-auto flex items-center justify-between gap-3">
        {team ? (
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
            {poll.teams.slice(0, shownTeams).map((t) => (
              <span key={t.id} className="flex min-w-0 items-center gap-2">
                <TeamPortraits members={t.members} agents={agents} size="sm" />
                <span className="max-w-48 truncate text-sm font-medium">
                  {t.name}
                </span>
              </span>
            ))}
            {extra > 0 && (
              <span className="text-muted text-sm font-semibold">+{extra}</span>
            )}
          </div>
        ) : (
          <div className="flex -space-x-2">
            {poll.options.slice(0, shownIcons).map((id) => (
              <img
                key={id}
                src={agents.get(id)?.iconUrl}
                alt={agents.get(id)?.name ?? id}
                title={agents.get(id)?.name ?? id}
                loading="lazy"
                className="ring-panel h-9 w-9 rounded-full ring-2"
              />
            ))}
            {extra > 0 && (
              <span className="bg-raised ring-panel text-muted flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold ring-2">
                +{extra}
              </span>
            )}
          </div>
        )}
        <span className="text-primary shrink-0 text-sm font-semibold whitespace-nowrap tabular-nums">
          {poll.total} {poll.total === 1 ? "vote" : "votes"}
        </span>
      </div>
    </Link>
  );
}
