import { ClientEvents } from "@waifu-picker/contracts";
import type { LiveSocket } from "../state/env.js";

interface Hold {
  onConnect: () => void;
}

const held = new WeakMap<LiveSocket, Map<string, Set<Hold>>>();

/**
 * Joins a room on the server and keeps it joined while anyone holds it.
 * The room is joined by the first holder and left when the last one releases. On every
 * `connect` of the socket every held room is joined again; each holder's `onConnect` runs on every
 * `connect` except the first of a socket that was not yet connected when it was first held.
 * @param socket the live connection
 * @param room room name, see `rooms` in contracts
 * @param onConnect called on every `connect` while this hold lasts
 * @returns the release function; calling it more than once does nothing
 */
export const holdRoom = (
  socket: LiveSocket,
  room: string,
  onConnect: () => void,
): (() => void) => {
  let byRoom = held.get(socket);
  if (!byRoom) {
    const rooms = new Map<string, Set<Hold>>();
    byRoom = rooms;
    held.set(socket, rooms);
    let reconnect = socket.connected;
    socket.on("connect", () => {
      const refetch = reconnect;
      reconnect = true;
      for (const [name, holds] of rooms) {
        socket.emit(ClientEvents.join, name);
        if (refetch) for (const hold of holds) hold.onConnect();
      }
    });
  }
  let holds = byRoom.get(room);
  if (!holds) {
    holds = new Set();
    byRoom.set(room, holds);
    if (socket.connected) socket.emit(ClientEvents.join, room);
  }
  const hold: Hold = { onConnect };
  holds.add(hold);
  const rooms = byRoom;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    const current = rooms.get(room);
    if (!current) return;
    current.delete(hold);
    if (current.size === 0) {
      rooms.delete(room);
      socket.emit(ClientEvents.leave, room);
    }
  };
};
