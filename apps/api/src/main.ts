import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { RedisStore } from "connect-redis";
import { createClient } from "redis";
import { AppModule } from "./app.module.js";
import { loadEnv } from "./config/env.js";
import { RedisIoAdapter } from "./live/redis-io.adapter.js";
import { configureApp, SESSION_TTL_SECONDS } from "./session/session.setup.js";

const env = loadEnv();

const sessionClient = createClient({ url: env.valkeyUrl });
await sessionClient.connect();

const app = await NestFactory.create<NestExpressApplication>(
  AppModule.register(env),
);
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

app.enableShutdownHooks();
await app.listen(env.port);
