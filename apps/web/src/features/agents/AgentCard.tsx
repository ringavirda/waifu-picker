import type { Agent } from "@waifu-picker/zzz";
import { Link } from "react-router";

const elementClass: Record<string, string> = {
  physical: "bg-element-physical",
  fire: "bg-element-fire",
  ice: "bg-element-ice",
  electric: "bg-element-electric",
  ether: "bg-element-ether",
};

const rankClass = { S: "bg-rank-s", A: "bg-rank-a" };

export function AgentCard({ agent }: { agent: Agent }) {
  return (
    <Link
      to={`/agents/${agent.id}`}
      className="flex items-center gap-3 rounded-lg border border-gray-200 bg-white p-3 no-underline"
    >
      <img
        src={agent.iconUrl}
        alt=""
        loading="lazy"
        className="h-14 w-14 rounded-full bg-gray-200"
        onError={(event) => {
          event.currentTarget.style.visibility = "hidden";
        }}
      />
      <div className="min-w-0">
        <div className="truncate font-semibold text-gray-900">{agent.name}</div>
        <div className="flex gap-1 text-xs text-white">
          <span
            className={`rounded px-1.5 ${elementClass[agent.elementSlug] ?? "bg-gray-500"}`}
          >
            {agent.element}
          </span>
          <span className={`rounded px-1.5 ${rankClass[agent.rank]}`}>
            {agent.rank}
          </span>
        </div>
      </div>
    </Link>
  );
}
