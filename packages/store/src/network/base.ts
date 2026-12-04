import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import type { AppEnv } from "../state/env.js";

export const envOf = (extra: unknown): AppEnv => extra as AppEnv;

const baseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = (args, queryApi, options) =>
  fetchBaseQuery({
    baseUrl: envOf(queryApi.extra).baseUrl,
    credentials: "include",
  })(args, queryApi, options);

export const baseApi = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: ["Polls", "Poll", "Teams", "Team", "Likes", "Comments"],
  endpoints: () => ({}),
});
