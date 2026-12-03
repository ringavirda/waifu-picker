import { useGetLikesQuery, useSetLikeMutation } from "@waifu-picker/store";
import type { Target } from "@waifu-picker/contracts";

import { HeartIcon } from "../../ui/icons";

export function LikeButton({ target }: { target: Target }) {
  const { data } = useGetLikesQuery(target);
  const [setLike, { isLoading }] = useSetLikeMutation();
  if (!data) {
    return <span className="bg-raised h-10 w-24 animate-pulse rounded-lg" />;
  }
  return (
    <button
      type="button"
      aria-pressed={data.liked}
      disabled={isLoading}
      onClick={() => setLike({ target, liked: !data.liked })}
      className={`btn ${
        data.liked
          ? "border-element-ether bg-element-ether/15 text-element-ether hover:border-element-ether"
          : "hover:text-element-ether"
      }`}
    >
      <HeartIcon filled={data.liked} className="h-4 w-4" />
      {data.liked ? "Liked" : "Like"}
      <span data-testid="likes" className="tabular-nums">
        {data.count}
      </span>
    </button>
  );
}

/** The like count alone, for lists. */
export function LikeCount({ target }: { target: Target }) {
  const { data } = useGetLikesQuery(target);
  return (
    <span
      className="text-muted inline-flex items-center gap-1.5 text-sm tabular-nums"
      title="Likes"
    >
      <HeartIcon filled={data?.liked ?? false} className="h-4 w-4" />
      <span className="sr-only">Likes:</span>
      {data?.count ?? "-"}
    </span>
  );
}
