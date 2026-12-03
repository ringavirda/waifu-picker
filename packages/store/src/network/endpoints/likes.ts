import { rooms, type LikeState, type Target } from "@waifu-picker/contracts";
import { pollsApi as api } from "./polls.js";
import { follow, sameTarget, targetKey } from "../cache.js";

export const likesApi = api.injectEndpoints({
  endpoints: (build) => ({
    getLikes: build.query<LikeState, Target>({
      query: ({ type, id }) => `/api/likes/${type}/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, target) => [
        { type: "Likes", id: targetKey(target) },
      ],
      onCacheEntryAdded: async (
        target,
        { updateCachedData, dispatch, ...lifecycle },
      ) => {
        await follow(
          lifecycle,
          rooms.target(target),
          {
            "likes:changed": (changed) => {
              if (!sameTarget(changed.target, target)) return;
              updateCachedData((likes) => {
                likes.count = changed.count;
              });
            },
          },
          () =>
            dispatch(
              likesApi.util.invalidateTags([
                { type: "Likes", id: targetKey(target) },
              ]),
            ),
        );
      },
    }),

    setLike: build.mutation<LikeState, { target: Target; liked: boolean }>({
      query: ({ target, liked }) => ({
        url: `/api/likes/${target.type}/${encodeURIComponent(target.id)}`,
        method: liked ? "PUT" : "DELETE",
      }),
      onQueryStarted: async ({ target }, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled;
        dispatch(likesApi.util.upsertQueryData("getLikes", target, data));
      },
    }),
  }),
});

export const { useGetLikesQuery, useSetLikeMutation } = likesApi;
