import { z } from "zod";
import { AgentId, TeamId } from "./ids.js";
import { PublicUser } from "./public-user.js";

/** Bounds shared by the team form and the server; `size` is the number of members. */
export const TEAM_LIMITS = {
  nameMax: 40,
  noteMax: 280,
  size: 3,
} as const;

/** One up vote (1) or one down vote (-1). */
export const TeamVoteValue = z.union([z.literal(1), z.literal(-1)]);
export type TeamVoteValue = z.infer<typeof TeamVoteValue>;

/** Body of POST /teams: three different agents. */
export const CreateTeamBody = z.object({
  name: z.string().trim().min(1).max(TEAM_LIMITS.nameMax),
  note: z.string().max(TEAM_LIMITS.noteMax).optional(),
  members: z
    .array(AgentId)
    .length(TEAM_LIMITS.size)
    .refine((ids) => new Set(ids).size === ids.length, {
      message: "Members must be different agents",
    }),
});
export type CreateTeamBody = z.infer<typeof CreateTeamBody>;

/** A team in lists. `score` is up votes minus down votes; `createdAt` is an ISO 8601 string. */
export const TeamSummary = z.object({
  id: TeamId,
  name: z.string(),
  note: z.string().nullable(),
  author: PublicUser,
  members: z.array(AgentId),
  score: z.number().int(),
  createdAt: z.string(),
});
export type TeamSummary = z.infer<typeof TeamSummary>;

/** A team with the requesting voter's vote, `null` when they have not voted. */
export const TeamView = TeamSummary.extend({
  myVote: TeamVoteValue.nullable(),
});
export type TeamView = z.infer<typeof TeamView>;

/** Body of PUT /teams/:id/vote. */
export const TeamVoteBody = z.object({
  value: TeamVoteValue,
});
export type TeamVoteBody = z.infer<typeof TeamVoteBody>;

/** Live score of a team, sent as `team:score`. */
export const TeamScore = z.object({
  teamId: TeamId,
  score: z.number().int(),
});
export type TeamScore = z.infer<typeof TeamScore>;

/** A team as a poll shows it: enough to draw an option. */
export const PollTeam = z.object({
  id: TeamId,
  name: z.string(),
  members: z.array(AgentId),
});
export type PollTeam = z.infer<typeof PollTeam>;
