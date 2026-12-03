import { useGetAgentsQuery } from "@waifu-picker/store";
import { filterAgents, parseAgentFilters } from "@waifu-picker/zzz";
import { useSearchParams } from "react-router";

import { useFavorites } from "../favorites/useFavorites";
import { AgentCard } from "./AgentCard";
import { AgentFilters } from "./AgentFilters";

export function AgentsPage() {
  const { data: agents, isLoading, isError } = useGetAgentsQuery();
  const [params] = useSearchParams();
  const { favorites, toggle } = useFavorites();

  if (isLoading) return <p>Loading agents...</p>;
  if (isError || !agents) return <p>Agents could not be loaded.</p>;

  const filters = parseAgentFilters(params, agents);
  const shown = filterAgents(agents, filters, favorites);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Agents</h1>
      <AgentFilters agents={agents} filters={filters} />
      <p className="text-sm text-gray-500">{shown.length} agents</p>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
    </div>
  );
}
