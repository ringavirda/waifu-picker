import {
  useAppSelector,
  useDeleteTeamMutation,
  useGetAgentsQuery,
  useGetTeamQuery,
} from "@waifu-picker/store";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { Empty, Loading } from "../../ui/states";
import { Comments } from "../comments/Comments";
import { hasStatus } from "../polls/status";
import { TeamPortraits } from "./TeamPortraits";
import { TeamVote } from "./TeamVote";

export function TeamPage() {
  const { id = "" } = useParams();
  const { data: team, isLoading, error } = useGetTeamQuery(id);
  const { data: agents } = useGetAgentsQuery();
  const [deleteTeam] = useDeleteTeamMutation();
  const user = useAppSelector((state) => state.session.user);
  const navigate = useNavigate();
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (isLoading) return <Loading>Loading team...</Loading>;
  if (!team || hasStatus(error, 404)) {
    return (
      <Empty
        title={
          hasStatus(error, 404)
            ? "No such team."
            : "The team could not be loaded."
        }
      >
        <Link to="/teams">Back to the teams</Link>
      </Empty>
    );
  }

  const byId = new Map(agents?.map((a) => [a.id, a]));
  const canDelete = user && (user.id === team.author.id || user.isAdmin);

  const remove = async () => {
    const result = await deleteTeam(team.id);
    if (!("error" in result)) {
      navigate("/teams");
      return;
    }
    setDeleteError(
      hasStatus(result.error, 409)
        ? "A poll uses this team. Delete the poll first."
        : "The team could not be deleted.",
    );
  };

  return (
    <article className="space-y-10">
      <Link to="/teams" className="text-muted block w-fit text-sm">
        All teams
      </Link>
      <header className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight wrap-anywhere sm:text-4xl">
          {team.name}
        </h1>
        {team.note && (
          <p className="text-muted max-w-3xl text-lg wrap-anywhere">
            {team.note}
          </p>
        )}
        <p className="text-muted text-sm">
          by <Link to={`/users/${team.author.id}`}>{team.author.name}</Link> on{" "}
          {new Date(team.createdAt).toLocaleDateString()}
        </p>
      </header>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-10">
        <section className="space-y-4">
          <TeamPortraits members={team.members} agents={byId} size="lg" />
          <ul className="grid gap-3 sm:grid-cols-3">
            {team.members.map((member) => {
              const agent = byId.get(member);
              return (
                <li key={member}>
                  <Link
                    to={`/agents/${agent?.slug ?? member}`}
                    className="panel hover:border-muted flex items-center gap-3 p-3 hover:no-underline"
                  >
                    <img
                      src={agent?.iconUrl}
                      alt=""
                      loading="lazy"
                      className="h-12 w-12 rounded-full"
                    />
                    <span className="text-fg font-medium">
                      {agent?.name ?? member}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="panel space-y-4 p-5">
            <TeamVote team={team} />
            <Link
              to={`/polls/new?kind=team&with=${team.id}`}
              className="btn btn-primary"
            >
              Make a poll
            </Link>
          </div>
          {deleteError && (
            <p role="alert" className="text-danger">
              {deleteError}
            </p>
          )}
          {canDelete && (
            <button
              type="button"
              onClick={remove}
              className="btn border-danger/60 text-danger hover:border-danger"
            >
              Delete
            </button>
          )}
        </aside>
        <div className="lg:col-start-1">
          <Comments target={{ type: "team", id: team.id }} />
        </div>
      </div>
    </article>
  );
}
