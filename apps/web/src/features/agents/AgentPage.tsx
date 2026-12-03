import { useGetAgentsQuery } from "@waifu-picker/store";
import { formatBirthday } from "@waifu-picker/zzz";
import { Link, Navigate, useParams } from "react-router";

import { Empty, Loading } from "../../ui/states";
import { Comments } from "../comments/Comments";
import { FavoriteButton } from "../favorites/FavoriteButton";
import { useFavorites } from "../favorites/useFavorites";
import { LikeButton } from "../likes/LikeButton";
import { AgentArt } from "./AgentArt";
import { artBackground } from "./art";
import { ElementBadge, RankBadge, TagBadge } from "./badges";

export function AgentPage() {
  const { slug = "" } = useParams();
  const { data: agents, isLoading, isError } = useGetAgentsQuery();
  const { favorites, toggle } = useFavorites();

  if (isLoading) return <Loading>Loading agent...</Loading>;
  if (isError || !agents) {
    return <Empty title="Agents could not be loaded." />;
  }

  const agent = agents.find((a) => a.slug === slug);
  const byId = agent ? undefined : agents.find((a) => a.id === slug);
  if (byId) return <Navigate to={`/agents/${byId.slug}`} replace />;
  if (!agent) {
    return (
      <Empty title="No such agent.">
        <Link to="/agents">Back to the agents</Link>
      </Empty>
    );
  }

  const facts: [string, string][] = [
    ["Element", agent.element],
    ["Role", agent.role],
    ["Rank", agent.rank],
    ...(agent.gender ? [["Gender", agent.gender] as [string, string]] : []),
    ...(agent.birthday
      ? [["Birthday", formatBirthday(agent.birthday)] as [string, string]]
      : []),
    ["Signature W-Engine", agent.weapon ?? "-"],
    ["Key stats", agent.keyStats.join(", ") || "-"],
  ];

  return (
    <article className="space-y-6">
      <Link to="/agents" className="text-muted block w-fit text-sm">
        All agents
      </Link>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:gap-12">
        <div
          className="panel relative aspect-[3/4] overflow-hidden lg:sticky lg:top-24 lg:max-h-[calc(100vh-8rem)] lg:w-full"
          style={artBackground(agent)}
        >
          <div
            className="absolute inset-x-0 top-0 h-1"
            style={{ backgroundColor: agent.color }}
          />
          <AgentArt src={agent.imageUrl} alt={agent.name} className="p-4" />
        </div>
        <div className="space-y-8">
          <header className="space-y-4">
            <div className="flex items-center gap-4">
              <RankBadge rank={agent.rank} className="h-14 w-14 text-4xl" />
              <h1 className="min-w-0 text-4xl font-bold tracking-tight wrap-anywhere sm:text-5xl">
                {agent.name}
              </h1>
            </div>
            <div className="flex flex-wrap gap-2">
              <ElementBadge agent={agent} />
              <TagBadge>{agent.role}</TagBadge>
              {agent.gender && <TagBadge>{agent.gender}</TagBadge>}
            </div>
            <div className="flex items-center gap-3">
              <LikeButton target={{ type: "agent", id: agent.id }} />
              <FavoriteButton
                favorite={favorites.has(agent.id)}
                name={agent.name}
                onToggle={() => toggle(agent.id)}
                className="bg-raised border-line border"
              />
            </div>
          </header>
          <dl className="panel divide-line divide-y">
            {facts.map(([term, value]) => (
              <div key={term} className="flex justify-between gap-4 px-5 py-3">
                <dt className="text-muted">{term}</dt>
                <dd className="text-right font-medium">{value}</dd>
              </div>
            ))}
          </dl>
          {agent.stats.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-semibold">Stats at level 1</h2>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {agent.stats.map((stat) => (
                  <div
                    key={stat.name}
                    className={`panel px-4 py-3 ${
                      agent.keyStats.includes(stat.name)
                        ? "border-primary/60"
                        : ""
                    }`}
                  >
                    <dt className="text-muted text-xs">{stat.name}</dt>
                    <dd className="text-xl font-bold tabular-nums">
                      {stat.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
          <Comments target={{ type: "agent", id: agent.id }} />
        </div>
      </div>
    </article>
  );
}
