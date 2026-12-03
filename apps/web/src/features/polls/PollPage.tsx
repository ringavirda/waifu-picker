import {
  useAppSelector,
  useDeletePollMutation,
  useGetAgentsQuery,
  useGetPollQuery,
  useVoteMutation,
} from "@waifu-picker/store";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { Empty, Loading } from "../../ui/states";
import { Comments } from "../comments/Comments";
import { LikeButton } from "../likes/LikeButton";

const hasStatus = (error: unknown, status: number): boolean =>
  typeof error === "object" &&
  error !== null &&
  "status" in error &&
  error.status === status;

export function PollPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: poll, isLoading, error, refetch } = useGetPollQuery(id);
  const { data: agents } = useGetAgentsQuery();
  const [vote, voting] = useVoteMutation();
  const [deletePoll] = useDeletePollMutation();
  const user = useAppSelector((state) => state.session.user);
  const [copied, setCopied] = useState(false);
  const [deleteFailed, setDeleteFailed] = useState(false);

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

  const agentOf = (agentId: string) => agents?.find((a) => a.id === agentId);
  const nameOf = (agentId: string) => agentOf(agentId)?.name ?? agentId;
  const canDelete = user && (user.id === poll.author.id || user.isAdmin);

  const copy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
  };

  const cast = async (agentId: string) => {
    const result = await vote({ pollId: poll.id, agentId });
    if ("error" in result && hasStatus(result.error, 409)) refetch();
  };

  const remove = async () => {
    const result = await deletePoll(poll.id);
    if ("error" in result) {
      setDeleteFailed(true);
      return;
    }
    navigate("/polls");
  };

  const leader = Math.max(0, ...poll.options.map((o) => poll.votes[o] ?? 0));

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
        <section className="panel space-y-1 p-2 sm:p-3">
          <ul>
            {poll.options.map((agentId) => {
              const agent = agentOf(agentId);
              const count = poll.votes[agentId] ?? 0;
              const share = poll.total > 0 ? (count / poll.total) * 100 : 0;
              const mine = poll.myVote === agentId;
              const leading = count > 0 && count === leader;
              return (
                <li
                  key={agentId}
                  className={`flex items-center gap-3 rounded-xl p-3 sm:gap-4 ${
                    mine ? "bg-primary/10 ring-primary/50 ring-1" : ""
                  }`}
                >
                  <Link
                    to={`/agents/${agent?.slug ?? agentId}`}
                    className="shrink-0"
                  >
                    <img
                      src={agent?.iconUrl}
                      alt={nameOf(agentId)}
                      className="h-14 w-14 rounded-full"
                    />
                  </Link>
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate font-semibold">
                        {nameOf(agentId)}
                        {mine && (
                          <span className="text-primary ml-2 text-xs font-semibold">
                            Your vote
                          </span>
                        )}
                      </span>
                      <span className="text-muted shrink-0 text-sm tabular-nums">
                        <span
                          data-testid={`votes-${agentId}`}
                          className="text-fg font-semibold"
                        >
                          {count}
                        </span>{" "}
                        ({Math.round(share)}%)
                      </span>
                    </div>
                    <div className="bg-raised h-2.5 overflow-hidden rounded-full">
                      <div
                        className={`h-full rounded-full transition-[width] duration-500 ${
                          leading ? "bg-primary" : "bg-muted"
                        }`}
                        style={{ width: `${share}%` }}
                      />
                    </div>
                  </div>
                  {poll.myVote === null && (
                    <button
                      type="button"
                      disabled={voting.isLoading}
                      onClick={() => cast(agentId)}
                      className="btn btn-primary shrink-0"
                    >
                      Vote
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
        <aside className="space-y-4 lg:sticky lg:top-24 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="panel space-y-1 p-5">
            <p data-testid="total" className="text-3xl font-bold tabular-nums">
              {poll.total} {poll.total === 1 ? "vote" : "votes"}
            </p>
            {poll.myVote !== null ? (
              <p className="text-muted">You voted for {nameOf(poll.myVote)}</p>
            ) : (
              <p className="text-muted">Pick one agent. One vote each.</p>
            )}
          </div>
          {hasStatus(voting.error, 409) && (
            <p role="alert" className="text-danger">
              You already voted in this poll
            </p>
          )}
          {voting.isError && !hasStatus(voting.error, 409) && (
            <p role="alert" className="text-danger">
              Your vote did not go through. Try again.
            </p>
          )}
          {deleteFailed && (
            <p role="alert" className="text-danger">
              The poll could not be deleted.
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <LikeButton target={{ type: "poll", id: poll.id }} />
            <button type="button" onClick={copy} className="btn">
              {copied ? "Copied" : "Copy link"}
            </button>
            {canDelete && (
              <button
                type="button"
                onClick={remove}
                className="btn border-danger/60 text-danger hover:border-danger"
              >
                Delete
              </button>
            )}
          </div>
        </aside>
        <div className="lg:col-start-1">
          <Comments target={{ type: "poll", id: poll.id }} />
        </div>
      </div>
    </article>
  );
}
