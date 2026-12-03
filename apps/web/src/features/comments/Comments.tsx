import { COMMENT_MAX, type Target } from "@waifu-picker/contracts";
import {
  useAddCommentMutation,
  useAppSelector,
  useDeleteCommentMutation,
  useGetCommentsQuery,
} from "@waifu-picker/store";
import { useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router";

export function Comments({ target }: { target: Target }) {
  const { data: comments, isLoading, isError } = useGetCommentsQuery(target);
  const [addComment, adding] = useAddCommentMutation();
  const [deleteComment] = useDeleteCommentMutation();
  const { user, loginEnabled } = useAppSelector((state) => state.session);
  const { pathname, search } = useLocation();
  const [text, setText] = useState("");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!text.trim()) return;
    const result = await addComment({ target, text });
    if (!("error" in result)) setText("");
  };

  return (
    <section className="space-y-3">
      <h2 className="text-lg font-semibold">Comments</h2>
      {user ? (
        <form onSubmit={submit} className="space-y-2">
          <textarea
            aria-label="Comment"
            value={text}
            maxLength={COMMENT_MAX}
            onChange={(event) => setText(event.target.value)}
            className="block w-full rounded border bg-white p-2"
            rows={3}
          />
          <button
            type="submit"
            disabled={adding.isLoading || !text.trim()}
            className="bg-primary cursor-pointer rounded px-3 py-1 text-white disabled:opacity-50"
          >
            Post
          </button>
          {adding.isError && <p role="alert">The comment was not saved</p>}
        </form>
      ) : loginEnabled ? (
        <a
          href={`/api/auth/google?returnTo=${encodeURIComponent(pathname + search)}`}
        >
          Sign in to comment
        </a>
      ) : (
        <p className="text-gray-500">
          Sign in to comment (login is not configured on this server)
        </p>
      )}
      {isLoading && <p>Loading comments...</p>}
      {isError && <p>Comments could not be loaded.</p>}
      <ul className="space-y-3">
        {comments?.map((comment) => (
          <li key={comment.id} className="break-words">
            <p className="text-sm text-gray-500">
              <Link to={`/users/${comment.author.id}`}>
                {comment.author.name}
              </Link>{" "}
              {new Date(comment.createdAt).toLocaleString()}
            </p>
            <p className="whitespace-pre-wrap">{comment.text}</p>
            {user && (user.id === comment.author.id || user.isAdmin) && (
              <button
                type="button"
                onClick={() => deleteComment({ target, id: comment.id })}
                className="cursor-pointer text-sm underline"
              >
                Delete
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
