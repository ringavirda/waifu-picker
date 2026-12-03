import type { PollSummary } from "@waifu-picker/contracts";
import type { Agent } from "@waifu-picker/zzz";
import { Link } from "react-router";

const shownIcons = 5;

export function PollCard({
  poll,
  agents,
}: {
  poll: PollSummary;
  agents: ReadonlyMap<string, Agent>;
}) {
  const extra = poll.options.length - shownIcons;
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
        <div className="flex -space-x-2">
          {poll.options.slice(0, shownIcons).map((id) => (
            <img
              key={id}
              src={agents.get(id)?.iconUrl}
              alt={agents.get(id)?.name ?? id}
              title={agents.get(id)?.name ?? id}
              loading="lazy"
              className="bg-raised ring-panel h-9 w-9 rounded-full ring-2"
            />
          ))}
          {extra > 0 && (
            <span className="bg-raised ring-panel text-muted flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold ring-2">
              +{extra}
            </span>
          )}
        </div>
        <span className="text-primary text-sm font-semibold tabular-nums">
          {poll.total} {poll.total === 1 ? "vote" : "votes"}
        </span>
      </div>
    </Link>
  );
}
