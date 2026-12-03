import { z } from "zod";
import { AgentId, PollId } from "./ids.js";
import { PublicUser } from "./public-user.js";

/** Bounds shared by the poll form and the server. */
export const POLL_LIMITS = {
  titleMax: 80,
  descriptionMax: 280,
  optionsMin: 2,
  optionsMax: 8,
} as const;

/** Body of POST /polls: the agents are the options, in order. */
export const CreatePollBody = z.object({
  title: z.string().trim().min(1).max(POLL_LIMITS.titleMax),
  description: z.string().max(POLL_LIMITS.descriptionMax).optional(),
  options: z
    .array(AgentId)
    .min(POLL_LIMITS.optionsMin)
    .max(POLL_LIMITS.optionsMax)
    .refine((ids) => new Set(ids).size === ids.length, {
      message: "Options must be different agents",
    }),
});
export type CreatePollBody = z.infer<typeof CreatePollBody>;

/** Body of POST /polls/:id/votes. */
export const VoteBody = z.object({
  agentId: AgentId,
});
export type VoteBody = z.infer<typeof VoteBody>;

/** A poll in lists. `createdAt` is an ISO 8601 string. */
export const PollSummary = z.object({
  id: PollId,
  title: z.string(),
  author: PublicUser,
  options: z.array(AgentId),
  total: z.number().int().nonnegative(),
  createdAt: z.string(),
});
export type PollSummary = z.infer<typeof PollSummary>;

/** A poll with its tally; `myVote` is the agent the requesting voter chose, if any. */
export const PollView = PollSummary.extend({
  description: z.string().nullable(),
  votes: z.record(AgentId, z.number().int().nonnegative()),
  myVote: AgentId.nullable(),
});
export type PollView = z.infer<typeof PollView>;

/** Live tally of a poll, sent as `poll:results`. */
export const PollResults = z.object({
  pollId: PollId,
  votes: z.record(AgentId, z.number().int().nonnegative()),
  total: z.number().int().nonnegative(),
});
export type PollResults = z.infer<typeof PollResults>;
