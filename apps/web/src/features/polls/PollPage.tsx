import {
  useAppSelector,
  useGetAgentsQuery,
  useGetPollQuery,
  useVoteMutation,
} from "@waifu-picker/store";
import { Link, useParams } from "react-router";

import { Empty, Loading } from "../../ui/states";
import { Comments } from "../comments/Comments";
import { PollActions } from "./PollActions";
import { PollOptions } from "./PollOptions";
import { PollTally } from "./PollTally";
import { hasStatus } from "./status";

export function PollPage() {
  const { id = "" } = useParams();
  const { data: poll, isLoading, error, refetch } = useGetPollQuery(id);
  const { data: agents } = useGetAgentsQuery();
  const [vote, voting] = useVoteMutation();
  const user = useAppSelector((state) => state.session.user);

  if (isLoading) return <Loading>Loading poll...</Loading>;
  if (!poll) {
    return (
      <Empty
        title={
          hasStatus(error, 404)
            ? "No such poll."
            : "The poll could not be loaded."
        }
      >
        <Link to="/polls">Back to the polls</Link>
      </Empty>
    );
  }

  const nameOf = (id: string) =>
    poll.teams.find((t) => t.id === id)?.name ??
    agents?.find((a) => a.id === id)?.name ??
    id;
  const canDelete = user && (user.id === poll.author.id || user.isAdmin);

  const cast = async (option: string) => {
    const result = await vote({ pollId: poll.id, option });
    if ("error" in result && hasStatus(result.error, 409)) refetch();
  };

  return (
    <article className="space-y-10">
      <Link to="/polls" className="text-muted block w-fit text-sm">
        All polls
      </Link>
      <header className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight wrap-anywhere sm:text-4xl">
          {poll.title}
        </h1>
        {poll.description && (
          <p className="text-muted max-w-3xl text-lg wrap-anywhere">
            {poll.description}
          </p>
        )}
        <p className="text-muted text-sm">
          by <Link to={`/users/${poll.author.id}`}>{poll.author.name}</Link> on{" "}
          {new Date(poll.createdAt).toLocaleDateString()}
        </p>
      </header>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-10">
        <PollOptions
          poll={poll}
          agents={agents}
          voting={voting.isLoading}
          onVote={cast}
        />
        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <PollTally
            poll={poll}
            votedFor={poll.myVote === null ? null : nameOf(poll.myVote)}
            voteError={voting.error}
            voteFailed={voting.isError}
          />
          <PollActions pollId={poll.id} canDelete={Boolean(canDelete)} />
        </aside>
        <div className="lg:col-start-1">
          <Comments target={{ type: "poll", id: poll.id }} />
        </div>
      </div>
    </article>
  );
}
