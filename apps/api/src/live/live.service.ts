import { Injectable } from "@nestjs/common";
import type { ServerEventMap } from "@waifu-picker/contracts";
import { LiveGateway } from "./live.gateway.js";

@Injectable()
export class LiveService {
  constructor(private readonly gateway: LiveGateway) {}

  /** Sends `event` to every socket in `room`, on every api instance. */
  emit<E extends keyof ServerEventMap>(
    room: string,
    event: E,
    payload: ServerEventMap[E],
  ) {
    this.gateway.server.to(room).emit(event, payload);
  }
}
