import {
  useAppSelector,
  useGetAgentsQuery,
  useListTeamsQuery,
} from "@waifu-picker/store";
import { Link } from "react-router";

import { PageTitle } from "../../ui/PageTitle";
import { Empty, Loading } from "../../ui/states";
import { TeamVote } from "./TeamVote";

export function TeamsPage() {
  const { data: teams, isLoading, isError } = useListTeamsQuery();
  const { data: agents } = useGetAgentsQuery();
  const user = useAppSelector((state) => state.session.user);

  const byId = new Map(agents?.map((a) => [a.id, a]));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageTitle title="Teams">
        {user ? (
          <Link to="/teams/new" className="btn btn-primary">
            New team
          </Link>
        ) : (
          <span className="text-muted text-sm">Sign in to create a team</span>
        )}
      </PageTitle>
      {isLoading && <Loading>Loading teams...</Loading>}
      {isError && <Empty title="Teams could not be loaded." />}
      {teams?.length === 0 && <Empty title="No teams yet." />}
      <ol className="space-y-3">
        {teams?.map((team, index) => (
          <li
            key={team.id}
            data-testid={`team-${team.id}`}
            className="panel flex items-center gap-3 p-3 sm:gap-4 sm:p-4"
          >
            <span className="text-muted w-6 shrink-0 text-center font-semibold tabular-nums sm:w-8">
              {index + 1}
            </span>
            <Link
              to={`/teams/${team.id}`}
              className="group min-w-0 flex-1 space-y-2 hover:no-underline md:w-64 md:flex-none"
            >
              <span className="block truncate text-lg font-semibold group-hover:underline">
                {team.name}
              </span>
              <span className="flex gap-2 sm:gap-3">
                {team.members.map((id) => {
                  const agent = byId.get(id);
                  return (
                    <span
                      key={id}
                      className="flex w-12 flex-col items-center gap-1 sm:w-16"
                    >
                      <img
                        src={agent?.iconUrl}
                        alt={agent?.name ?? id}
                        title={agent?.name ?? id}
                        loading="lazy"
                        className="bg-raised h-12 w-12 rounded-full sm:h-16 sm:w-16"
                      />
                      <span className="text-muted hidden w-full truncate text-center text-xs sm:block">
                        {agent?.name ?? id}
                      </span>
                    </span>
                  );
                })}
              </span>
            </Link>
            <p className="text-muted hidden min-w-0 flex-1 text-sm wrap-anywhere md:line-clamp-2">
              {team.note}
            </p>
            <TeamVote team={team} />
          </li>
        ))}
      </ol>
    </div>
  );
}
