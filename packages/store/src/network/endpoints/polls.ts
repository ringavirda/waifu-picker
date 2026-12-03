import {
  rooms,
  type CreatePollBody,
  type PollSummary,
  type PollView,
} from "@waifu-picker/contracts";
import { baseApi as api } from "../base.js";
import { follow } from "../cache.js";

const insertPoll = (list: PollSummary[], poll: PollSummary): void => {
  if (list.some((p) => p.id === poll.id)) return;
  list.unshift(poll);
};

export const pollsApi = api.injectEndpoints({
  endpoints: (build) => ({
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
          () => dispatch(pollsApi.util.invalidateTags(["Polls"])),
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
          dispatch(pollsApi.util.invalidateTags([{ type: "Poll", id }]));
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
        dispatch(pollsApi.util.upsertQueryData("getPoll", data.id, data));
        dispatch(
          pollsApi.util.updateQueryData("listPolls", undefined, (list) =>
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
          pollsApi.util.updateQueryData("listPolls", undefined, (list) => {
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
        dispatch(pollsApi.util.upsertQueryData("getPoll", pollId, data));
      },
    }),
  }),
});

export const {
  useListPollsQuery,
  useGetPollQuery,
  useCreatePollMutation,
  useDeletePollMutation,
  useVoteMutation,
} = pollsApi;
