import { useGetAgentsQuery, useListPollsQuery } from "@waifu-picker/store";
import { nextBirthday } from "@waifu-picker/zzz";
import { Link } from "react-router";

import { AgentTiles } from "../features/agents/AgentTiles";
import { BirthdayHero } from "../features/agents/BirthdayHero";
import { PollCard } from "../features/polls/PollCard";

export function HomePage() {
  const { data: agents } = useGetAgentsQuery();
  const { data: polls } = useListPollsQuery();
  const next = agents ? nextBirthday(agents, new Date()) : null;
  const agent = next?.agent ?? agents?.[0] ?? null;
  const names = new Map(agents?.map((a) => [a.id, a]));
  const start = agent && agents ? agents.indexOf(agent) + 1 : 0;
  const more = agents
    ? Array.from(
        { length: Math.min(6, agents.length - 1) },
        (_, i) => agents[(start + i) % agents.length],
      )
    : [];

  return (
    <div className="space-y-14">
      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div className="space-y-6">
          <p className="text-primary text-sm font-semibold tracking-widest uppercase">
            Zenless Zone Zero
          </p>
          <h1 className="text-5xl font-black tracking-tight italic sm:text-6xl xl:text-7xl">
            Waifu Picker
          </h1>
          <p className="text-muted max-w-xl text-lg xl:text-xl">
            Pick and vote for Zenless Zone Zero agents, and like and comment on
            them.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to="/agents" className="btn btn-primary px-6 py-3">
              Browse the agents
            </Link>
            <Link to="/polls" className="btn px-6 py-3">
              See the polls
            </Link>
          </div>
          <p className="text-sm">
            <a href="/privacy">Privacy policy</a>
          </p>
        </div>
        <BirthdayHero agent={agent} next={next} />
      </section>
      {more.length > 0 && (
        <AgentTiles agents={more} total={agents?.length ?? 0} />
      )}
      {polls && polls.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight">Latest polls</h2>
            <Link to="/polls">All polls</Link>
          </div>
          <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
            {polls.slice(0, 4).map((poll) => (
              <li key={poll.id}>
                <PollCard poll={poll} agents={names} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
