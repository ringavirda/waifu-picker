import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import {
  rooms,
  type CommentBody,
  type CommentView,
  type CreatePollBody,
  type LikeState,
  type MeResponse,
  type PollSummary,
  type PollView,
  type ServerEventMap,
  type Target,
  type UserProfile,
} from "@waifu-picker/contracts";
import {
  toAgents,
  ZZZ_STORE,
  type Agent,
  type ZzzAvatars,
  type ZzzLocs,
} from "@waifu-picker/zzz";
import type { AppEnv } from "../state/env.js";
import { holdRoom } from "./live.js";

const envOf = (extra: unknown): AppEnv => extra as AppEnv;

const baseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = (args, queryApi, options) =>
  fetchBaseQuery({
    baseUrl: envOf(queryApi.extra).baseUrl,
    credentials: "include",
  })(args, queryApi, options);

const MAX_COMMENTS = 50;

const targetKey = (target: Target): string => `${target.type}:${target.id}`;

const sameTarget = (a: Target, b: Target): boolean =>
  a.type === b.type && a.id === b.id;

const insertComment = (list: CommentView[], comment: CommentView): void => {
  if (list.some((c) => c.id === comment.id)) return;
  list.unshift(comment);
  list.splice(MAX_COMMENTS);
};

const insertPoll = (list: PollSummary[], poll: PollSummary): void => {
  if (list.some((p) => p.id === poll.id)) return;
  list.unshift(poll);
};

type Handlers = {
  [E in keyof ServerEventMap]?: (payload: ServerEventMap[E]) => void;
};

interface Lifecycle {
  cacheEntryRemoved: Promise<unknown>;
  extra: unknown;
}

/**
 * Keeps a cache entry live: holds the room, applies the server events in `handlers`
 * until the entry is removed, and calls `refetch` after every socket `connect`.
 */
const follow = async (
  lifecycle: Lifecycle,
  room: string,
  handlers: Handlers,
  refetch: () => void,
): Promise<void> => {
  const { socket } = envOf(lifecycle.extra);
  const release = holdRoom(socket, room, refetch);
  const bound = Object.entries(handlers) as [
    string,
    (payload: unknown) => void,
  ][];
  for (const [event, handler] of bound) socket.on(event, handler);
  await lifecycle.cacheEntryRemoved;
  for (const [event, handler] of bound) socket.off(event, handler);
  release();
};

export const api = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: ["Polls", "Poll", "Likes", "Comments"],
  endpoints: (build) => ({
    getAgents: build.query<Agent[], void>({
      queryFn: async (_arg, _api, _options, query) => {
        const [avatars, locs] = await Promise.all([
          query(`${ZZZ_STORE}/avatars.json`),
          query(`${ZZZ_STORE}/locs.json`),
        ]);
        if (avatars.error) return { error: avatars.error };
        if (locs.error) return { error: locs.error };
        return {
          data: toAgents(
            avatars.data as ZzzAvatars,
            (locs.data as ZzzLocs).en ?? {},
          ),
        };
      },
    }),

    getMe: build.query<MeResponse, void>({
      query: () => "/api/me",
    }),

    logout: build.mutation<void, void>({
      query: () => ({ url: "/api/auth/logout", method: "POST" }),
      invalidatesTags: ["Poll", "Likes"],
      onQueryStarted: async (_arg, { dispatch, queryFulfilled }) => {
        await queryFulfilled;
        dispatch(
          api.util.updateQueryData("getMe", undefined, (me) => {
            me.user = null;
          }),
        );
      },
    }),

    getUser: build.query<UserProfile, string>({
      query: (id) => `/api/users/${encodeURIComponent(id)}`,
    }),

    listPolls: build.query<PollSummary[], void>({
      query: () => "/api/polls",
      providesTags: ["Polls"],
      onCacheEntryAdded: async (
        _arg,
        { updateCachedData, dispatch, ...lifecycle },
      ) => {
        await follow(
          lifecycle,
          rooms.polls,
          {
            "poll:created": (poll) =>
              updateCachedData((list) => insertPoll(list, poll)),
            "poll:deleted": ({ id }) =>
              updateCachedData((list) => {
                const at = list.findIndex((p) => p.id === id);
                if (at >= 0) list.splice(at, 1);
              }),
          },
          () => dispatch(api.util.invalidateTags(["Polls"])),
        );
      },
    }),

    getPoll: build.query<PollView, string>({
      query: (id) => `/api/polls/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: "Poll", id }],
      onCacheEntryAdded: async (
        id,
        { updateCachedData, dispatch, ...lifecycle },
      ) => {
        const refetch = () =>
          dispatch(api.util.invalidateTags([{ type: "Poll", id }]));
        await follow(
          lifecycle,
          rooms.target({ type: "poll", id }),
          {
            "poll:results": (results) => {
              if (results.pollId !== id) return;
              updateCachedData((poll) => {
                poll.votes = results.votes;
                poll.total = results.total;
              });
            },
            "poll:deleted": (deleted) => {
              if (deleted.id === id) refetch();
            },
          },
          refetch,
        );
      },
    }),

    createPoll: build.mutation<PollView, CreatePollBody>({
      query: (body) => ({ url: "/api/polls", method: "POST", body }),
      onQueryStarted: async (_arg, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled;
        dispatch(api.util.upsertQueryData("getPoll", data.id, data));
        dispatch(
          api.util.updateQueryData("listPolls", undefined, (list) =>
            insertPoll(list, data),
          ),
        );
      },
    }),

    deletePoll: build.mutation<void, string>({
      query: (id) => ({
        url: `/api/polls/${encodeURIComponent(id)}`,
        method: "DELETE",
      }),
      onQueryStarted: async (id, { dispatch, queryFulfilled }) => {
        await queryFulfilled;
        dispatch(
          api.util.updateQueryData("listPolls", undefined, (list) => {
            const at = list.findIndex((p) => p.id === id);
            if (at >= 0) list.splice(at, 1);
          }),
        );
      },
    }),

    vote: build.mutation<PollView, { pollId: string; agentId: string }>({
      query: ({ pollId, agentId }) => ({
        url: `/api/polls/${encodeURIComponent(pollId)}/votes`,
        method: "POST",
        body: { agentId },
      }),
      onQueryStarted: async ({ pollId }, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled;
        dispatch(api.util.upsertQueryData("getPoll", pollId, data));
      },
    }),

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
              api.util.invalidateTags([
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
        dispatch(api.util.upsertQueryData("getLikes", target, data));
      },
    }),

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
              api.util.invalidateTags([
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
          api.util.updateQueryData("getComments", target, (list) =>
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
          api.util.updateQueryData("getComments", target, (list) => {
            const at = list.findIndex((c) => c.id === id);
            if (at >= 0) list.splice(at, 1);
          }),
        );
      },
    }),
  }),
});

export const {
  useGetAgentsQuery,
  useGetMeQuery,
  useLogoutMutation,
  useGetUserQuery,
  useListPollsQuery,
  useGetPollQuery,
  useCreatePollMutation,
  useDeletePollMutation,
  useVoteMutation,
  useGetLikesQuery,
  useSetLikeMutation,
  useGetCommentsQuery,
  useAddCommentMutation,
  useDeleteCommentMutation,
} = api;
