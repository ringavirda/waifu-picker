import { useGetAgentsQuery, useListPollsQuery } from "@waifu-picker/store";
import { formatBirthday, nextBirthday } from "@waifu-picker/zzz";
import { Link } from "react-router";

import { AgentArt } from "../features/agents/AgentArt";
import { artBackground } from "../features/agents/art";
import { ElementBadge, RankBadge, TagBadge } from "../features/agents/badges";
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
  const label = !next
    ? "Featured agent"
    : next.days === 0
      ? "Birthday today"
      : `Next birthday: ${formatBirthday(next.birthday)}, ${
          next.days === 1 ? "tomorrow" : `in ${next.days} days`
        }`;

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
        {agent ? (
          <Link
            to={`/agents/${agent.slug}`}
            className="panel group text-fg relative block aspect-[4/5] overflow-hidden hover:no-underline sm:aspect-[4/3]"
            style={artBackground(agent)}
          >
            <img
              src={agent.imageUrl}
              alt={agent.name}
              className="absolute inset-0 h-full w-full object-contain object-bottom pt-4 transition duration-500 group-hover:scale-105"
            />
            <div className="from-page/90 absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-linear-to-t to-transparent p-5 pt-16">
              <div className="space-y-2">
                <p
                  className={`w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-widest uppercase ring-1 ${
                    next?.days === 0
                      ? "bg-primary text-on-primary ring-primary"
                      : "bg-page/80 text-fg ring-line"
                  }`}
                >
                  {label}
                </p>
                <p className="text-3xl font-bold">{agent.name}</p>
                <div className="flex flex-wrap gap-1.5">
                  <ElementBadge agent={agent} />
                  <TagBadge>{agent.role}</TagBadge>
                </div>
              </div>
              <RankBadge rank={agent.rank} className="h-12 w-12 text-3xl" />
            </div>
          </Link>
        ) : (
          <div className="panel aspect-[4/5] animate-pulse sm:aspect-[4/3]" />
        )}
      </section>
      {more.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-2xl font-bold tracking-tight">
              Meet the agents
            </h2>
            <Link to="/agents">All {agents?.length} agents</Link>
          </div>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
            {more.map((a) => (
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
