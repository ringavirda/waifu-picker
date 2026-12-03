import type { Agent } from "@waifu-picker/zzz";
import { Link } from "react-router";

import { AgentArt } from "./AgentArt";
import { artBackground } from "./art";
import { RankBadge } from "./badges";

interface Props {
  agents: Agent[];
  total: number;
}

export function AgentTiles({ agents, total }: Props) {
  return (
    <section className="space-y-4">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="text-2xl font-bold tracking-tight">Meet the agents</h2>
        <Link to="/agents">All {total} agents</Link>
      </div>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {agents.map((a) => (
          <li key={a.id}>
            <Link
              to={`/agents/${a.slug}`}
              className="panel group text-fg relative block aspect-[3/4] overflow-hidden hover:no-underline"
              style={artBackground(a)}
            >
              <AgentArt
                src={a.imageUrl}
                alt=""
                lazy
                className="transition duration-500 group-hover:scale-105"
              />
              <div className="from-page/90 absolute inset-x-0 bottom-0 flex items-center justify-between gap-2 bg-linear-to-t to-transparent p-3 pt-10">
                <span className="truncate font-bold">{a.name}</span>
                <RankBadge rank={a.rank} className="h-7 w-7 text-base" />
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
