import { z } from "zod";
import { AgentId, PollId, TeamId } from "./ids.js";
import { PublicUser } from "./public-user.js";
import { PollTeam } from "./teams.js";

/** Bounds shared by the poll form and the server. */
export const POLL_LIMITS = {
  titleMax: 80,
  descriptionMax: 280,
  optionsMin: 2,
  optionsMax: 8,
} as const;

/** What a poll's options are: all agents or all teams. */
export const PollKind = z.enum(["agent", "team"]);
export type PollKind = z.infer<typeof PollKind>;

const pollFields = {
  title: z.string().trim().min(1).max(POLL_LIMITS.titleMax),
  description: z.string().max(POLL_LIMITS.descriptionMax).optional(),
};

/** Body of POST /polls: the agents or the teams are the options, in order. */
export const CreatePollBody = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("agent"),
    ...pollFields,
    options: z
      .array(AgentId)
      .min(POLL_LIMITS.optionsMin)
      .max(POLL_LIMITS.optionsMax)
      .refine((ids) => new Set(ids).size === ids.length, {
        message: "Options must be different agents",
      }),
  }),
  z.object({
    kind: z.literal("team"),
    ...pollFields,
    options: z
      .array(TeamId)
      .min(POLL_LIMITS.optionsMin)
      .max(POLL_LIMITS.optionsMax)
      .refine((ids) => new Set(ids).size === ids.length, {
        message: "Options must be different teams",
      }),
  }),
]);
export type CreatePollBody = z.infer<typeof CreatePollBody>;

/** An option of a poll: an agent id or a team id. */
const OptionId = z.union([AgentId, TeamId]);

/** Body of POST /polls/:id/votes. */
export const VoteBody = z.object({
  option: OptionId,
});
export type VoteBody = z.infer<typeof VoteBody>;

/** A poll in lists. `createdAt` is an ISO 8601 string. */
export const PollSummary = z.object({
  id: PollId,
  title: z.string(),
  author: PublicUser,
  kind: PollKind,
  options: z.array(OptionId),
  teams: z.array(PollTeam),
  total: z.number().int().nonnegative(),
  createdAt: z.string(),
});
export type PollSummary = z.infer<typeof PollSummary>;

/** A poll with its tally; `myVote` is the option the requesting voter chose, if any. `teams` is empty in an agent poll. */
export const PollView = PollSummary.extend({
  description: z.string().nullable(),
  votes: z.record(OptionId, z.number().int().nonnegative()),
  myVote: OptionId.nullable(),
});
export type PollView = z.infer<typeof PollView>;

/** Live tally of a poll, sent as `poll:results`. */
export const PollResults = z.object({
  pollId: PollId,
  votes: z.record(OptionId, z.number().int().nonnegative()),
  total: z.number().int().nonnegative(),
});
export type PollResults = z.infer<typeof PollResults>;
