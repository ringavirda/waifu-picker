import {
  useAppSelector,
  useGetAgentsQuery,
  useListTeamsQuery,
} from "@waifu-picker/store";
import { Link } from "react-router";

import { PageTitle } from "../../ui/PageTitle";
import { Empty, Loading } from "../../ui/states";
import { TeamPortraits } from "./TeamPortraits";
import { TeamVote } from "./TeamVote";

export function TeamsPage() {
  const { data: teams, isLoading, isError } = useListTeamsQuery();
  const { data: agents } = useGetAgentsQuery();
  const user = useAppSelector((state) => state.session.user);

  const byId = new Map(agents?.map((a) => [a.id, a]));

  return (
    <div className="space-y-6">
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
              className="min-w-0 flex-1 truncate font-semibold"
            >
              {team.name}
            </Link>
            <TeamPortraits members={team.members} agents={byId} size="sm" />
            <TeamVote team={team} />
          </li>
        ))}
      </ol>
    </div>
  );
}
