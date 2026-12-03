import type { Agent } from "@waifu-picker/zzz";
import { Link } from "react-router";

import { FavoriteButton } from "../favorites/FavoriteButton";
import { LikeCount } from "../likes/LikeButton";
import { artBackground } from "./art";
import { ElementBadge, RankBadge, TagBadge } from "./badges";

interface Props {
  agent: Agent;
  favorite: boolean;
  onToggleFavorite: () => void;
}

export function AgentCard({ agent, favorite, onToggleFavorite }: Props) {
  return (
    <article className="panel group hover:border-muted relative flex h-full flex-col overflow-hidden transition duration-200 hover:-translate-y-1 hover:shadow-2xl hover:shadow-black/50">
      <div className="h-1" style={{ backgroundColor: agent.color }} />
      <Link
        to={`/agents/${agent.id}`}
        className="text-fg flex flex-1 flex-col hover:no-underline focus-visible:-outline-offset-2"
      >
        <div
          className="relative aspect-[3/4] overflow-hidden"
          style={artBackground(agent)}
        >
          <img
            src={agent.imageUrl}
            alt=""
            loading="lazy"
            decoding="async"
            className="absolute inset-0 h-full w-full object-contain object-bottom transition duration-500 group-hover:scale-105"
            onError={(event) => {
              event.currentTarget.style.visibility = "hidden";
            }}
          />
          <div className="from-panel absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t to-transparent" />
          <RankBadge
            rank={agent.rank}
            className="absolute top-3 left-3 h-10 w-10 text-2xl"
          />
        </div>
        <div className="relative -mt-12 flex-1 space-y-3 px-4 pb-4">
          <h2 className="truncate text-2xl font-bold tracking-tight drop-shadow">
            {agent.name}
          </h2>
          <div className="flex flex-wrap gap-1.5">
            <ElementBadge agent={agent} />
            <TagBadge>{agent.role}</TagBadge>
            {agent.gender && <TagBadge>{agent.gender}</TagBadge>}
          </div>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-muted shrink-0">W-Engine</dt>
              <dd className="truncate text-right font-medium">
                {agent.weapon ?? "-"}
              </dd>
            </div>
            {agent.keyStats.length > 0 && (
              <div className="space-y-1.5">
                <dt className="text-muted">Key stats</dt>
                <dd className="flex flex-wrap gap-1">
                  {agent.keyStats.map((stat) => (
                    <span
                      key={stat}
                      className="bg-raised rounded px-1.5 py-0.5 text-xs"
                    >
                      {stat}
                    </span>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        </div>
      </Link>
      <div className="border-line flex items-center justify-between border-t px-4 py-2.5">
        <LikeCount target={{ type: "agent", id: agent.id }} />
        <span className="text-muted text-xs">#{agent.id}</span>
      </div>
      <FavoriteButton
        favorite={favorite}
        name={agent.name}
        onToggle={onToggleFavorite}
        className="absolute top-4 right-3"
      />
    </article>
  );
}
