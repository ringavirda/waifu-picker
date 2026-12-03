import {
  useAppSelector,
  useDeletePollMutation,
  useGetAgentsQuery,
  useGetPollQuery,
  useVoteMutation,
} from "@waifu-picker/store";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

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

  if (isLoading) return <p>Loading poll...</p>;
  if (!poll) {
    return (
      <p>
        {hasStatus(error, 404)
          ? "No such poll."
          : "The poll could not be loaded."}{" "}
        <Link to="/polls">Back to the polls</Link>
      </p>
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

  return (
    <article className="space-y-4">
      <h1 className="text-2xl font-bold wrap-anywhere">{poll.title}</h1>
      {poll.description && <p className="wrap-anywhere">{poll.description}</p>}
      <p className="text-sm text-gray-500">
        by <Link to={`/users/${poll.author.id}`}>{poll.author.name}</Link>
      </p>
      <ul className="space-y-3">
        {poll.options.map((agentId) => {
          const count = poll.votes[agentId] ?? 0;
          const share = poll.total > 0 ? (count / poll.total) * 100 : 0;
          return (
            <li key={agentId} className="flex items-center gap-3">
              <img
                src={agentOf(agentId)?.iconUrl}
                alt=""
                className="h-12 w-12 shrink-0 rounded-full bg-gray-200"
              />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2">
                  <span className="truncate font-semibold">
                    {nameOf(agentId)}
                  </span>
                  <span data-testid={`votes-${agentId}`}>{count}</span>
                </div>
                <div className="h-2 rounded bg-gray-200">
                  <div
                    className="bg-primary h-2 rounded"
                    style={{ width: `${share}%` }}
                  />
                </div>
              </div>
              {poll.myVote === null && (
                <button
                  type="button"
                  disabled={voting.isLoading}
                  onClick={() => cast(agentId)}
                  className="bg-primary cursor-pointer rounded px-3 py-1 text-white disabled:opacity-50"
                >
                  Vote
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p data-testid="total">
        {poll.total} {poll.total === 1 ? "vote" : "votes"}
      </p>
      {poll.myVote !== null && <p>You voted for {nameOf(poll.myVote)}</p>}
      {hasStatus(voting.error, 409) && (
        <p role="alert">You already voted in this poll</p>
      )}
      {voting.isError && !hasStatus(voting.error, 409) && (
        <p role="alert">Your vote did not go through. Try again.</p>
      )}
      {deleteFailed && <p role="alert">The poll could not be deleted.</p>}
      <div className="flex flex-wrap items-center gap-3">
        <LikeButton target={{ type: "poll", id: poll.id }} />
        <button
          type="button"
          onClick={copy}
          className="cursor-pointer rounded border bg-white px-3 py-1"
        >
          {copied ? "Copied" : "Copy link"}
        </button>
        {canDelete && (
          <button
            type="button"
            onClick={remove}
            className="cursor-pointer rounded border border-red-400 bg-white px-3 py-1 text-red-700"
          >
            Delete
          </button>
        )}
      </div>
      <Comments target={{ type: "poll", id: poll.id }} />
      <p>
        <Link to="/polls">Back to the polls</Link>
      </p>
    </article>
  );
}
