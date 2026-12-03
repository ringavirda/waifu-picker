import { useGetAgentsQuery } from "@waifu-picker/store";
import { filterAgents, parseAgentFilters } from "@waifu-picker/zzz";
import { Link, useSearchParams } from "react-router";

import { PageTitle } from "../../ui/PageTitle";
import { Empty } from "../../ui/states";
import { useFavorites } from "../favorites/useFavorites";
import { AgentCard } from "./AgentCard";
import { AgentFilters } from "./AgentFilters";

const grid =
  "grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 min-[1800px]:grid-cols-6";

export function AgentsPage() {
  const { data: agents, isLoading, isError } = useGetAgentsQuery();
  const [params] = useSearchParams();
  const { favorites, toggle } = useFavorites();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageTitle title="Agents" />
        <ul className={grid} aria-label="Loading agents">
          {Array.from({ length: 8 }, (_, i) => (
            <li key={i} className="panel aspect-[3/5] animate-pulse" />
          ))}
        </ul>
      </div>
    );
  }
  if (isError || !agents) {
    return <Empty title="Agents could not be loaded." />;
  }

  const filters = parseAgentFilters(params, agents);
  const shown = filterAgents(agents, filters, favorites);
  return (
    <div className="space-y-6">
      <PageTitle title="Agents">
        <p className="text-muted text-sm">
          {shown.length} of {agents.length} agents
        </p>
      </PageTitle>
      <AgentFilters agents={agents} filters={filters} />
      {shown.length === 0 ? (
        <Empty title="No agents match these filters.">
          <Link to="/agents">Clear the filters</Link>
        </Empty>
      ) : (
        <ul className={grid}>
          {shown.map((agent) => (
            <li key={agent.id}>
              <AgentCard
                agent={agent}
                favorite={favorites.has(agent.id)}
                onToggleFavorite={() => toggle(agent.id)}
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
