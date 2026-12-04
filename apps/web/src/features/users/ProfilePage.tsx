import { useGetAgentsQuery, useGetUserQuery } from "@waifu-picker/store";
import { Link, useParams } from "react-router";

import { ChartIcon } from "../../ui/icons";
import { Empty, Loading } from "../../ui/states";
import { PollCard } from "../polls/PollCard";
import { TeamPortraits } from "../teams/TeamPortraits";
import { Avatar } from "./Avatar";

export function ProfilePage() {
  const { id = "" } = useParams();
  const { data: profile, isLoading } = useGetUserQuery(id, {
    refetchOnMountOrArgChange: true,
  });
  const { data: agents } = useGetAgentsQuery();

  if (isLoading) return <Loading>Loading profile...</Loading>;
  if (!profile) {
    return (
      <Empty title="No such user.">
        <Link to="/polls">Back to the polls</Link>
      </Empty>
    );
  }

  const { user, polls, teams, comments } = profile;
  const byId = new Map(agents?.map((a) => [a.id, a]));
  return (
    <article className="space-y-10">
      <header className="panel flex items-center gap-5 p-6">
        <Avatar
          url={user.avatarUrl}
          name={user.name}
          className="h-20 w-20 text-3xl"
        />
        <div className="min-w-0 space-y-1">
          <h1 className="truncate text-3xl font-bold tracking-tight">
            {user.name}
          </h1>
          <p className="text-muted text-sm">
            {polls.length} {polls.length === 1 ? "poll" : "polls"},{" "}
            {teams.length} {teams.length === 1 ? "team" : "teams"},{" "}
            {comments.length} {comments.length === 1 ? "comment" : "comments"}
          </p>
        </div>
      </header>
      <section className="space-y-4">
        <h2 className="text-2xl font-bold tracking-tight">Polls</h2>
        {polls.length === 0 ? (
          <Empty title="No polls yet." />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {polls.map((poll) => (
              <li key={poll.id}>
                <PollCard poll={poll} agents={byId} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="space-y-4">
        <h2 className="text-2xl font-bold tracking-tight">Teams</h2>
        {teams.length === 0 ? (
          <Empty title="No teams yet." />
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
            {teams.map((team) => (
              <li key={team.id} className="panel space-y-3 p-5">
                <Link
                  to={`/teams/${team.id}`}
                  className="block text-lg font-semibold wrap-anywhere"
                >
                  {team.name}
                </Link>
                <div className="flex items-center justify-between gap-3">
                  <TeamPortraits
                    members={team.members}
                    agents={byId}
                    size="md"
                  />
                  <span className="text-primary text-sm font-semibold tabular-nums">
                    {team.score}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="space-y-4">
        <h2 className="text-2xl font-bold tracking-tight">Comments</h2>
        {comments.length === 0 ? (
          <Empty title="No comments yet." />
        ) : (
          <ul className="space-y-3">
            {comments.map((comment) => {
              const agent =
                comment.target.type === "agent"
                  ? byId.get(comment.target.id)
                  : undefined;
              return (
                <li key={comment.id} className="panel flex gap-4 p-4">
                  {agent ? (
                    <img
                      src={agent.iconUrl}
                      alt=""
                      loading="lazy"
                      className="h-10 w-10 shrink-0 rounded-full"
                    />
                  ) : (
                    <span className="bg-raised text-muted flex h-10 w-10 shrink-0 items-center justify-center rounded-full">
                      <ChartIcon />
                    </span>
                  )}
                  <div className="min-w-0 space-y-1">
                    <p className="text-muted text-xs">
                      On{" "}
                      {agent
                        ? agent.name
                        : comment.target.type === "team"
                          ? "a team"
                          : "a poll"}
                      , {new Date(comment.createdAt).toLocaleString()}
                    </p>
                    <Link
                      to={
                        agent
                          ? `/agents/${agent.slug}`
                          : `/${comment.target.type === "poll" ? "polls" : comment.target.type === "team" ? "teams" : "agents"}/${comment.target.id}`
                      }
                      className="text-fg block break-words whitespace-pre-wrap"
                    >
                      {comment.text}
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </article>
  );
}
