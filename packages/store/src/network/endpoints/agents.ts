import {
  toAgents,
  ZZZ_STORE,
  type Agent,
  type ZzzAvatars,
  type ZzzLocs,
} from "@waifu-picker/zzz";
import { baseApi as api } from "../base.js";

export const agentsApi = api.injectEndpoints({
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
  }),
});

export const { useGetAgentsQuery } = agentsApi;
