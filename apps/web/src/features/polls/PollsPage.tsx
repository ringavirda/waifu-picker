import {
  useAppSelector,
  useGetAgentsQuery,
  useListPollsQuery,
} from "@waifu-picker/store";
import { Link } from "react-router";

import { PageTitle } from "../../ui/PageTitle";
import { Empty, Loading } from "../../ui/states";
import { PollCard } from "./PollCard";

export function PollsPage() {
  const { data: polls, isLoading, isError } = useListPollsQuery();
  const { data: agents } = useGetAgentsQuery();
  const user = useAppSelector((state) => state.session.user);

  const byId = new Map(agents?.map((a) => [a.id, a]));

  return (
    <div className="space-y-6">
      <PageTitle title="Polls">
        {user ? (
          <Link to="/polls/new" className="btn btn-primary">
            Create a poll
          </Link>
        ) : (
          <span className="text-muted text-sm">Sign in to create a poll</span>
        )}
      </PageTitle>
      {isLoading && <Loading>Loading polls...</Loading>}
      {isError && <Empty title="Polls could not be loaded." />}
      {polls?.length === 0 && (
        <Empty title="No polls yet.">
          <p>The first poll you create shows up here for everyone.</p>
        </Empty>
      )}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {polls?.map((poll) => (
          <li key={poll.id}>
            <PollCard poll={poll} agents={byId} />
          </li>
        ))}
      </ul>
    </div>
  );
}
