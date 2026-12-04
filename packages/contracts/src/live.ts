import type { Target } from "./ids.js";
import type { PollResults, PollSummary } from "./polls.js";
import type { CommentDeleted, CommentView, LikesChanged } from "./social.js";
import type { TeamScore, TeamSummary } from "./teams.js";

/** Events a client sends to the server. */
export const ClientEvents = {
  join: "room:join",
  leave: "room:leave",
} as const;

/** Events the server sends to the clients in a room. */
export const ServerEvents = {
  pollCreated: "poll:created",
  pollDeleted: "poll:deleted",
  pollResults: "poll:results",
  likesChanged: "likes:changed",
  commentAdded: "comment:added",
  commentDeleted: "comment:deleted",
  teamCreated: "team:created",
  teamScore: "team:score",
  teamDeleted: "team:deleted",
} as const;

/** Room names: the poll list, the team list, and one room per target. */
export const rooms = {
  polls: "polls",
  teams: "teams",
  target: (target: Target): string => `${target.type}:${target.id}`,
} as const;

/** The only room names the server lets a client join. */
export const ROOM_PATTERN =
  /^(polls|teams|poll:[a-z0-9]{8}|team:[a-z0-9]{8}|agent:\d{3,6})$/;

/** Payload of each server event. poll:created and poll:deleted go to `polls`; poll:deleted also to the poll's room. team:created goes to `teams`; team:score and team:deleted to `teams` and the team's room. */
export interface ServerEventMap {
  "poll:created": PollSummary;
  "poll:deleted": { id: string };
  "poll:results": PollResults;
  "likes:changed": LikesChanged;
  "comment:added": CommentView;
  "comment:deleted": CommentDeleted;
  "team:created": TeamSummary;
  "team:score": TeamScore;
  "team:deleted": { id: string };
}
