import {
  rooms,
  type CreateTeamBody,
  type TeamSummary,
  type TeamView,
  type TeamVoteValue,
} from "@waifu-picker/contracts";
import { baseApi as api } from "../base.js";
import { follow } from "../cache.js";

/** Sorts a team list in place: score descending, ties newest first. */
export const sortTeams = (
  list: { score: number; createdAt: string }[],
): void => {
  list.sort(
    (a, b) => b.score - a.score || b.createdAt.localeCompare(a.createdAt),
  );
};

const insertTeam = (list: TeamView[], team: TeamView): void => {
  if (list.some((t) => t.id === team.id)) return;
  list.push(team);
  sortTeams(list);
};

const removeTeam = (list: TeamView[], id: string): void => {
  const at = list.findIndex((t) => t.id === id);
  if (at >= 0) list.splice(at, 1);
};

const replaceTeam = (list: TeamView[], team: TeamView): void => {
  const at = list.findIndex((t) => t.id === team.id);
  if (at >= 0) list[at] = team;
  sortTeams(list);
};

export const teamsApi = api.injectEndpoints({
  endpoints: (build) => ({
    listTeams: build.query<TeamView[], void>({
      query: () => "/api/teams",
      providesTags: ["Teams"],
      onCacheEntryAdded: async (
        _arg,
        { updateCachedData, dispatch, ...lifecycle },
      ) => {
        await follow(
          lifecycle,
          rooms.teams,
          {
            "team:created": (team: TeamSummary) =>
              updateCachedData((list) =>
                insertTeam(list, { ...team, myVote: null }),
              ),
            "team:score": ({ teamId, score }) =>
              updateCachedData((list) => {
                const row = list.find((t) => t.id === teamId);
                if (!row) return;
                row.score = score;
                sortTeams(list);
              }),
            "team:deleted": ({ id }) =>
              updateCachedData((list) => removeTeam(list, id)),
          },
          () => dispatch(teamsApi.util.invalidateTags(["Teams"])),
        );
      },
    }),

    getTeam: build.query<TeamView, string>({
      query: (id) => `/api/teams/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: "Team", id }],
      onCacheEntryAdded: async (
        id,
        { updateCachedData, dispatch, ...lifecycle },
      ) => {
        const refetch = () =>
          dispatch(teamsApi.util.invalidateTags([{ type: "Team", id }]));
        await follow(
          lifecycle,
          rooms.target({ type: "team", id }),
          {
            "team:score": ({ teamId, score }) => {
              if (teamId !== id) return;
              updateCachedData((team) => {
                team.score = score;
              });
            },
            "team:deleted": (deleted) => {
              if (deleted.id === id) refetch();
            },
          },
          refetch,
        );
      },
    }),

    createTeam: build.mutation<TeamView, CreateTeamBody>({
      query: (body) => ({ url: "/api/teams", method: "POST", body }),
      onQueryStarted: async (_arg, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled;
        dispatch(teamsApi.util.upsertQueryData("getTeam", data.id, data));
        dispatch(
          teamsApi.util.updateQueryData("listTeams", undefined, (list) =>
            insertTeam(list, data),
          ),
        );
      },
    }),

    deleteTeam: build.mutation<void, string>({
      query: (id) => ({
        url: `/api/teams/${encodeURIComponent(id)}`,
        method: "DELETE",
      }),
      onQueryStarted: async (id, { dispatch, queryFulfilled }) => {
        await queryFulfilled;
        dispatch(
          teamsApi.util.updateQueryData("listTeams", undefined, (list) =>
            removeTeam(list, id),
          ),
        );
      },
    }),

    voteTeam: build.mutation<
      TeamView,
      { teamId: string; value: TeamVoteValue | null }
    >({
      query: ({ teamId, value }) => ({
        url: `/api/teams/${encodeURIComponent(teamId)}/vote`,
        method: value === null ? "DELETE" : "PUT",
        body: value === null ? undefined : { value },
      }),
      onQueryStarted: async ({ teamId }, { dispatch, queryFulfilled }) => {
        const { data } = await queryFulfilled;
        dispatch(teamsApi.util.upsertQueryData("getTeam", teamId, data));
        dispatch(
          teamsApi.util.updateQueryData("listTeams", undefined, (list) =>
            replaceTeam(list, data),
          ),
        );
      },
    }),
  }),
});

export const {
  useListTeamsQuery,
  useGetTeamQuery,
  useCreateTeamMutation,
  useDeleteTeamMutation,
  useVoteTeamMutation,
} = teamsApi;
