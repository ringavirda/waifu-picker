import { commentsApi } from "./endpoints/comments.js";

export * from "./endpoints/agents.js";
export * from "./endpoints/auth.js";
export * from "./endpoints/polls.js";
export * from "./endpoints/likes.js";
export * from "./endpoints/comments.js";

/** The one api: each area's file injects its endpoints into the one before it. */
export const api = commentsApi;
