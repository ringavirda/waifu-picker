import { COMMENT_MAX, type Target } from "@waifu-picker/contracts";
import {
  useAddCommentMutation,
  useAppSelector,
  useDeleteCommentMutation,
  useGetCommentsQuery,
} from "@waifu-picker/store";
import { useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router";

import { Avatar } from "../users/Avatar";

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
    <section className="space-y-5">
      <h2 className="text-2xl font-bold tracking-tight">
        Comments
        {comments && comments.length > 0 && (
          <span className="text-muted ml-2 text-base font-normal">
            {comments.length}
          </span>
        )}
      </h2>
      {user ? (
        <form onSubmit={submit} className="panel space-y-3 p-4">
          <textarea
            aria-label="Comment"
            placeholder="Say something nice"
            value={text}
            maxLength={COMMENT_MAX}
            onChange={(event) => setText(event.target.value)}
            className="field"
            rows={3}
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-muted text-xs tabular-nums">
              {text.length}/{COMMENT_MAX}
            </span>
            <button
              type="submit"
              disabled={adding.isLoading || !text.trim()}
              className="btn btn-primary"
            >
              Post
            </button>
          </div>
          {adding.isError && (
            <p role="alert" className="text-danger">
              The comment was not saved
            </p>
          )}
        </form>
      ) : loginEnabled ? (
        <p className="panel text-muted p-4">
          <a
            href={`/api/auth/google?returnTo=${encodeURIComponent(pathname + search)}`}
          >
            Sign in to comment
          </a>
        </p>
      ) : (
        <p className="panel text-muted p-4">
          Sign in to comment (login is not configured on this server)
        </p>
      )}
      {isLoading && <p className="text-muted">Loading comments...</p>}
      {isError && <p className="text-danger">Comments could not be loaded.</p>}
      {comments?.length === 0 && (
        <p className="text-muted">No comments yet. Be the first.</p>
      )}
      <ul className="space-y-3">
        {comments?.map((comment) => (
          <li key={comment.id} className="flex gap-3">
            <Avatar
              url={comment.author.avatarUrl}
              name={comment.author.name}
              className="h-9 w-9"
            />
            <div className="bg-panel border-line min-w-0 flex-1 space-y-1 rounded-xl rounded-tl-sm border px-4 py-3">
              <p className="flex flex-wrap items-baseline gap-x-2 text-sm">
                <Link
                  to={`/users/${comment.author.id}`}
                  className="text-fg font-semibold"
                >
                  {comment.author.name}
                </Link>
                <span className="text-muted text-xs">
                  {new Date(comment.createdAt).toLocaleString()}
                </span>
                {user && (user.id === comment.author.id || user.isAdmin) && (
                  <button
                    type="button"
                    onClick={() => deleteComment({ target, id: comment.id })}
                    className="text-muted hover:text-danger ml-auto cursor-pointer text-xs"
                  >
                    Delete
                  </button>
                )}
              </p>
              <p className="break-words whitespace-pre-wrap">{comment.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
