import { z } from "zod";

/** Agent ids as Enka publishes them: three to six digits. */
export const AGENT_ID_PATTERN = /^\d{3,6}$/;

/** Poll ids: eight lowercase letters or digits. */
export const POLL_ID_PATTERN = /^[a-z0-9]{8}$/;

/** Team ids: eight lowercase letters or digits. */
export const TEAM_ID_PATTERN = /^[a-z0-9]{8}$/;

/** The id of a ZZZ agent, for example `"1011"`. */
export const AgentId = z.string().regex(AGENT_ID_PATTERN);
export type AgentId = z.infer<typeof AgentId>;

/** The id of a poll. */
export const PollId = z.string().regex(POLL_ID_PATTERN);
export type PollId = z.infer<typeof PollId>;

/** The id of a team. */
export const TeamId = z.string().regex(TEAM_ID_PATTERN);
export type TeamId = z.infer<typeof TeamId>;

/** What a like, a comment or a poll option can point at. */
export const TargetType = z.enum(["agent", "poll", "team"]);
export type TargetType = z.infer<typeof TargetType>;

/** A like or comment target; the id must match the form of its type. */
export const Target = z.discriminatedUnion("type", [
  z.object({ type: z.literal("agent"), id: AgentId }),
  z.object({ type: z.literal("poll"), id: PollId }),
  z.object({ type: z.literal("team"), id: TeamId }),
]);
export type Target = z.infer<typeof Target>;
