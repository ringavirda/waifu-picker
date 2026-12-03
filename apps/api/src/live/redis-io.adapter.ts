import { IoAdapter } from "@nestjs/platform-socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import { createClient } from "redis";
import type { ServerOptions } from "socket.io";

/** socket.io adapter that relays room emits between api instances through valkey. */
export class RedisIoAdapter extends IoAdapter {
  private adapterConstructor?: ReturnType<typeof createAdapter>;
  private readonly clients: Array<{ close(): Promise<unknown> }> = [];

  /** Opens the publish and subscribe connections; call before the app listens. */
  async connectToRedis(url: string): Promise<void> {
    const pub = createClient({ url });
    const sub = pub.duplicate();
    await Promise.all([pub.connect(), sub.connect()]);
    this.clients.push(pub, sub);
    this.adapterConstructor = createAdapter(
      ...([pub, sub] as unknown as Parameters<typeof createAdapter>),
    );
  }

  /** Closes the connections opened by {@link connectToRedis}. */
  async disconnect(): Promise<void> {
    await Promise.all(this.clients.map((client) => client.close()));
  }

  createIOServer(port: number, options?: ServerOptions) {
    const server = super.createIOServer(port, options);
    if (this.adapterConstructor) server.adapter(this.adapterConstructor);
    return server;
  }
}
