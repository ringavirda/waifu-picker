import { useGetLikesQuery, useSetLikeMutation } from "@waifu-picker/store";
import type { Target } from "@waifu-picker/contracts";

export function LikeButton({ target }: { target: Target }) {
  const { data } = useGetLikesQuery(target);
  const [setLike, { isLoading }] = useSetLikeMutation();
  if (!data) return null;
  return (
    <button
      type="button"
      aria-pressed={data.liked}
      disabled={isLoading}
      onClick={() => setLike({ target, liked: !data.liked })}
      className={`cursor-pointer rounded border px-3 py-1 ${
        data.liked ? "bg-primary text-white" : "bg-white"
      }`}
    >
      {data.liked ? "Liked" : "Like"}{" "}
      <span data-testid="likes">{data.count}</span>
    </button>
  );
}
