import { type ServerEventMap, type Target } from "@waifu-picker/contracts";
import { envOf } from "./base.js";
import { holdRoom } from "./live.js";

export const targetKey = (target: Target): string =>
  `${target.type}:${target.id}`;

export const sameTarget = (a: Target, b: Target): boolean =>
  a.type === b.type && a.id === b.id;

type Handlers = {
  [E in keyof ServerEventMap]?: (payload: ServerEventMap[E]) => void;
};

interface Lifecycle {
  cacheEntryRemoved: Promise<unknown>;
  extra: unknown;
}

/**
 * Keeps a cache entry live: holds the room, applies the server events in `handlers`
 * until the entry is removed, and calls `refetch` after every socket `connect`.
 */
export const follow = async (
  lifecycle: Lifecycle,
  room: string,
  handlers: Handlers,
  refetch: () => void,
): Promise<void> => {
  const { socket } = envOf(lifecycle.extra);
  const release = holdRoom(socket, room, refetch);
  const bound = Object.entries(handlers) as [
    string,
    (payload: unknown) => void,
  ][];
  for (const [event, handler] of bound) socket.on(event, handler);
  await lifecycle.cacheEntryRemoved;
  for (const [event, handler] of bound) socket.off(event, handler);
  release();
};
