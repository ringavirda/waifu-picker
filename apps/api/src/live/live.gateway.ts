import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import type { Server, Socket } from "socket.io";
import { ClientEvents, ROOM_PATTERN } from "@waifu-picker/contracts";

@WebSocketGateway()
export class LiveGateway {
  @WebSocketServer()
  server!: Server;

  /** Acknowledges with true when the socket joined, false when the room name is not allowed. */
  @SubscribeMessage(ClientEvents.join)
  async join(@ConnectedSocket() socket: Socket, @MessageBody() room: unknown) {
    if (typeof room !== "string" || !ROOM_PATTERN.test(room)) return false;
    await socket.join(room);
    return true;
  }

  @SubscribeMessage(ClientEvents.leave)
  async leave(@ConnectedSocket() socket: Socket, @MessageBody() room: unknown) {
    if (typeof room !== "string" || !ROOM_PATTERN.test(room)) return false;
    await socket.leave(room);
    return true;
  }
}
