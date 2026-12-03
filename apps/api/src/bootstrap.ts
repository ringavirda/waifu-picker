import type { DynamicModule } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { RedisStore } from "connect-redis";
import session from "express-session";
import { createClient } from "redis";
import { AppModule } from "./app.module.js";
import type { Env } from "./config/env.js";
import { RedisIoAdapter } from "./live/redis-io.adapter.js";
import { configureApp, SESSION_TTL_SECONDS } from "./session/session.setup.js";

export interface CreateAppOptions {
  /** Creates the application from the root module; defaults to `NestFactory.create`. */
  build?: (module: DynamicModule) => Promise<NestExpressApplication>;
  /** Keeps sessions in process memory and skips the valkey socket.io adapter; for tests without valkey. */
  memory?: boolean;
}

export interface CreatedApp {
  app: NestExpressApplication;
  /** Closes the app and the valkey connections opened by {@link createApp}. */
  close(): Promise<void>;
}

/**
 * Builds the api as it runs in production: the root module, the session on valkey and the
 * socket.io valkey adapter. The app is neither initialised nor listening.
 *
 * @param env validated environment, see `loadEnv`
 * @param options test seams; omit both for production
 * @throws when valkey at `env.valkeyUrl` cannot be reached and `memory` is not set
 */
export async function createApp(
  env: Env,
  options: CreateAppOptions = {},
): Promise<CreatedApp> {
  const build =
    options.build ??
    ((module: DynamicModule) =>
      NestFactory.create<NestExpressApplication>(module));
  const app = await build(AppModule.register(env));
  if (options.memory) {
    configureApp(app, env, new session.MemoryStore());
    return { app, close: () => app.close() };
  }

  const sessionClient = createClient({ url: env.valkeyUrl });
  await sessionClient.connect();
  configureApp(
    app,
    env,
    new RedisStore({
      client: sessionClient,
      prefix: "waifu:sess:",
      ttl: SESSION_TTL_SECONDS,
    }),
  );

  const ioAdapter = new RedisIoAdapter(app);
  await ioAdapter.connectToRedis(env.valkeyUrl);
  app.useWebSocketAdapter(ioAdapter);

  return {
    app,
    async close() {
      await app.close();
      await ioAdapter.disconnect();
      await sessionClient.close();
    },
  };
}
