import type { MeResponse, UserProfile } from "@waifu-picker/contracts";
import { baseApi as api } from "../base.js";

export const authApi = api.injectEndpoints({
  endpoints: (build) => ({
    getMe: build.query<MeResponse, void>({
      query: () => "/api/me",
    }),

    logout: build.mutation<void, void>({
      query: () => ({ url: "/api/auth/logout", method: "POST" }),
      invalidatesTags: ["Poll", "Teams", "Team", "Likes"],
      onQueryStarted: async (_arg, { dispatch, queryFulfilled }) => {
        await queryFulfilled;
        dispatch(
          authApi.util.updateQueryData("getMe", undefined, (me) => {
            me.user = null;
          }),
        );
      },
    }),

    getUser: build.query<UserProfile, string>({
      query: (id) => `/api/users/${encodeURIComponent(id)}`,
    }),
  }),
});

export const { useGetMeQuery, useLogoutMutation, useGetUserQuery } = authApi;
