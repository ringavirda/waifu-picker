import { useGetAgentsQuery } from "@waifu-picker/store";
import { useState } from "react";
import { Link } from "react-router";

export function HomePage() {
  const { data: agents } = useGetAgentsQuery();
  const [pick] = useState(() => Math.random());
  const agent = agents?.length
    ? agents[Math.floor(pick * agents.length)]
    : null;

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold">Waifu Picker</h1>
      <p>
        Pick and vote for Zenless Zone Zero agents, and like and comment on
        them. It is a teaching example of a modern web app.
      </p>
      <p className="flex gap-4">
        <Link to="/agents">Browse the agents</Link>
        <Link to="/polls">See the polls</Link>
        <a href="/privacy">Privacy policy</a>
      </p>
      {agent && (
        <Link to={`/agents/${agent.id}`} className="block w-fit">
          <img
            src={agent.imageUrl}
            alt={agent.name}
            className="max-h-96 max-w-full rounded-lg bg-gray-200"
          />
        </Link>
      )}
    </div>
  );
}
