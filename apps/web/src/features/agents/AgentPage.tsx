import { useGetAgentsQuery } from "@waifu-picker/store";
import { Link, useParams } from "react-router";

import { Comments } from "../comments/Comments";
import { LikeButton } from "../likes/LikeButton";

export function AgentPage() {
  const { id = "" } = useParams();
  const { data: agents, isLoading, isError } = useGetAgentsQuery();

  if (isLoading) return <p>Loading agent...</p>;
  if (isError || !agents) return <p>Agents could not be loaded.</p>;

  const agent = agents.find((a) => a.id === id);
  if (!agent) {
    return (
      <p>
        No such agent. <Link to="/agents">Back to the agents</Link>
      </p>
    );
  }
  return (
    <article className="space-y-4">
      <h1 className="text-2xl font-bold">{agent.name}</h1>
      <p>
        {agent.element}, {agent.role}, rank {agent.rank}
      </p>
      <img
        src={agent.imageUrl}
        alt={agent.name}
        className="max-h-[32rem] max-w-full rounded-lg bg-gray-200"
      />
      <LikeButton target={{ type: "agent", id: agent.id }} />
      <Comments target={{ type: "agent", id: agent.id }} />
      <p>
        <Link to="/agents">Back to the agents</Link>
      </p>
    </article>
  );
}
