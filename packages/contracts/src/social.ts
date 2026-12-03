import { z } from "zod";
import { Target } from "./ids.js";
import { PublicUser } from "./public-user.js";

/** Longest comment, in characters. */
export const COMMENT_MAX = 1000;

/** Answer of GET, PUT and DELETE /likes/:type/:id; `liked` is for the requesting voter. */
export const LikeState = z.object({
  count: z.number().int().nonnegative(),
  liked: z.boolean(),
});
export type LikeState = z.infer<typeof LikeState>;

/** Live like count of a target, sent as `likes:changed`. */
export const LikesChanged = z.object({
  target: Target,
  count: z.number().int().nonnegative(),
});
export type LikesChanged = z.infer<typeof LikesChanged>;

/** Body of POST /comments/:type/:id. */
export const CommentBody = z.object({
  text: z.string().trim().min(1).max(COMMENT_MAX),
});
export type CommentBody = z.infer<typeof CommentBody>;

/** A comment as returned and as sent in `comment:added`. `createdAt` is an ISO 8601 string. */
export const CommentView = z.object({
  id: z.string(),
  target: Target,
  author: PublicUser,
  text: z.string(),
  createdAt: z.string(),
});
export type CommentView = z.infer<typeof CommentView>;

/** Payload of `comment:deleted`. */
export const CommentDeleted = z.object({
  target: Target,
  id: z.string(),
});
export type CommentDeleted = z.infer<typeof CommentDeleted>;
