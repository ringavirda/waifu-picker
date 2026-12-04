import { z } from "zod";
import { CommentView } from "./social.js";
import { PollSummary } from "./polls.js";
import { PublicUser } from "./public-user.js";
import { TeamSummary } from "./teams.js";

export { PublicUser };

/** The signed-in user as the session sees them. */
export const SessionUser = PublicUser.extend({
  isAdmin: z.boolean(),
});
export type SessionUser = z.infer<typeof SessionUser>;

/** Answer of GET /me: `user` is null when nobody is signed in. */
export const MeResponse = z.object({
  user: SessionUser.nullable(),
  loginEnabled: z.boolean(),
});
export type MeResponse = z.infer<typeof MeResponse>;

/** Body of POST /auth/test-login, available only when the server runs with TEST_LOGIN. */
export const TestLoginBody = z.object({
  name: z.string().min(1).max(40),
});
export type TestLoginBody = z.infer<typeof TestLoginBody>;

/** Answer of GET /users/:id. */
export const UserProfile = z.object({
  user: PublicUser,
  polls: z.array(PollSummary),
  teams: z.array(TeamSummary),
  comments: z.array(CommentView),
});
export type UserProfile = z.infer<typeof UserProfile>;
