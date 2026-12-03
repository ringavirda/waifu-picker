import { useGetUserQuery } from "@waifu-picker/store";
import { Link, useParams } from "react-router";

export function ProfilePage() {
  const { id = "" } = useParams();
  const { data: profile, isLoading } = useGetUserQuery(id, {
    refetchOnMountOrArgChange: true,
  });

  if (isLoading) return <p>Loading profile...</p>;
  if (!profile) {
    return (
      <p>
        No such user. <Link to="/polls">Back to the polls</Link>
      </p>
    );
  }

  const { user, polls, comments } = profile;
  return (
    <article className="space-y-6">
      <header className="flex items-center gap-3">
        {user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt=""
            referrerPolicy="no-referrer"
            className="h-16 w-16 rounded-full bg-gray-200"
          />
        ) : (
          <div className="h-16 w-16 rounded-full bg-gray-200" />
        )}
        <h1 className="min-w-0 truncate text-2xl font-bold">{user.name}</h1>
      </header>
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Polls</h2>
        {polls.length === 0 ? (
          <p className="text-gray-500">No polls yet.</p>
        ) : (
          <ul className="space-y-1">
            {polls.map((poll) => (
              <li key={poll.id} className="wrap-anywhere">
                <Link to={`/polls/${poll.id}`}>{poll.title}</Link>
              </li>
            ))}
          </ul>
        )}
      </section>
      {comments.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Comments</h2>
          <ul className="space-y-2">
            {comments.map((comment) => (
              <li key={comment.id} className="break-words">
                <Link
                  to={`/${comment.target.type === "poll" ? "polls" : "agents"}/${comment.target.id}`}
                >
                  {comment.text}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
