import {
  rooms,
  type CommentBody,
  type CommentView,
  type Target,
} from "@waifu-picker/contracts";
import { likesApi as api } from "./likes.js";
import { follow, sameTarget, targetKey } from "../cache.js";

const MAX_COMMENTS = 50;

const insertComment = (list: CommentView[], comment: CommentView): void => {
  if (list.some((c) => c.id === comment.id)) return;
  list.unshift(comment);
  list.splice(MAX_COMMENTS);
};

export const commentsApi = api.injectEndpoints({
  endpoints: (build) => ({
    getComments: build.query<CommentView[], Target>({
      query: ({ type, id }) =>
        `/api/comments/${type}/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, target) => [
        { type: "Comments", id: targetKey(target) },
      ],
      onCacheEntryAdded: async (
        target,
        { updateCachedData, dispatch, ...lifecycle },
      ) => {
        await follow(
          lifecycle,
          rooms.target(target),
          {
            "comment:added": (comment) => {
              if (sameTarget(comment.target, target))
                updateCachedData((list) => insertComment(list, comment));
            },
            "comment:deleted": (deleted) => {
              if (!sameTarget(deleted.target, target)) return;
              updateCachedData((list) => {
                const at = list.findIndex((c) => c.id === deleted.id);
                if (at >= 0) list.splice(at, 1);
              });
            },
          },
          () =>
            dispatch(
              commentsApi.util.invalidateTags([
                { type: "Comments", id: targetKey(target) },
              ]),
            ),
        );
      },
    }),

    addComment: build.mutation<CommentView, { target: Target } & CommentBody>({
      query: ({ target, text }) => ({
        url: `/api/comments/${target.type}/${encodeURIComponent(target.id)}`,
        method: "POST",
        body: { text },
      }),
      onQueryStarted: async ({ target }, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled;
        dispatch(
          commentsApi.util.updateQueryData("getComments", target, (list) =>
            insertComment(list, data),
          ),
        );
      },
    }),

    deleteComment: build.mutation<void, { target: Target; id: string }>({
      query: ({ id }) => ({
        url: `/api/comments/${encodeURIComponent(id)}`,
        method: "DELETE",
      }),
      onQueryStarted: async ({ target, id }, { dispatch, queryFulfilled }) => {
        await queryFulfilled;
        dispatch(
          commentsApi.util.updateQueryData("getComments", target, (list) => {
            const at = list.findIndex((c) => c.id === id);
            if (at >= 0) list.splice(at, 1);
          }),
        );
      },
    }),
  }),
});

export const {
  useGetCommentsQuery,
  useAddCommentMutation,
  useDeleteCommentMutation,
} = commentsApi;
