import { io } from "socket.io-client";

/** The part of a socket.io client the store uses; socket.io-client's `Socket` fits. */
export interface LiveSocket {
  readonly connected: boolean;
  on(event: string, handler: (...args: any[]) => void): unknown;
  off(event: string, handler: (...args: any[]) => void): unknown;
  emit(event: string, ...args: any[]): unknown;
}

/** What the app hands to the store; it reaches every thunk and query as the extra argument. */
export interface AppEnv {
  /** Origin of the server, no trailing slash, e.g. `http://localhost:8080`. */
  baseUrl: string;
  socket: LiveSocket;
}

/**
 * Opens the live connection, websocket transport only.
 * @param baseUrl origin of the server
 * @returns the socket, already connecting
 */
export const createLiveSocket = (baseUrl: string): LiveSocket =>
  io(baseUrl, { transports: ["websocket"] });
