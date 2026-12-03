import {
  useAppSelector,
  useGetAgentsQuery,
  useListPollsQuery,
} from "@waifu-picker/store";
import { Link } from "react-router";

export function PollsPage() {
  const { data: polls, isLoading, isError } = useListPollsQuery();
  const { data: agents } = useGetAgentsQuery();
  const user = useAppSelector((state) => state.session.user);

  const names = new Map(agents?.map((a) => [a.id, a.name]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-2xl font-bold">Polls</h1>
        {user ? (
          <Link to="/polls/new">Create a poll</Link>
        ) : (
          <span className="text-sm text-gray-500">
            Sign in to create a poll
          </span>
        )}
      </div>
      {isLoading && <p>Loading polls...</p>}
      {isError && <p>Polls could not be loaded.</p>}
      {polls?.length === 0 && <p>No polls yet.</p>}
      <ul className="space-y-3">
        {polls?.map((poll) => (
          <li
            key={poll.id}
            className="rounded-lg border border-gray-200 bg-white p-3"
          >
            <Link
              to={`/polls/${poll.id}`}
              className="font-semibold wrap-anywhere"
            >
              {poll.title}
            </Link>
            <div className="text-sm text-gray-500">
              by {poll.author.name}, {poll.total}{" "}
              {poll.total === 1 ? "vote" : "votes"}
            </div>
            <div className="text-sm text-gray-500">
              {poll.options.map((id) => names.get(id) ?? id).join(", ")}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
