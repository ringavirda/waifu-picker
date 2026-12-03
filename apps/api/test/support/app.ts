import { randomUUID } from "node:crypto";
import { Controller, Get, type Type } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import { RedisStore } from "connect-redis";
import session from "express-session";
import passport from "passport";
import { createClient } from "redis";
import { AppModule } from "../../src/app.module.js";
import { loadEnv, type Env } from "../../src/config/env.js";
import { CurrentUser } from "../../src/auth/current-user.decorator.js";
import { RedisIoAdapter } from "../../src/live/redis-io.adapter.js";
import { PrismaService } from "../../src/prisma/prisma.service.js";
import {
  configureApp,
  SESSION_TTL_SECONDS,
} from "../../src/session/session.setup.js";

export const servicesUp = Boolean(
  process.env.TEST_DATABASE_URL && process.env.TEST_VALKEY_URL,
);

export function testEnv(
  overrides: Record<string, string | undefined> = {},
): Env {
  return loadEnv({
    DATABASE_URL: process.env.TEST_DATABASE_URL ?? "postgresql://unused",
    VALKEY_URL: process.env.TEST_VALKEY_URL ?? "redis://unused",
    PUBLIC_URL: "http://localhost:8080",
    SESSION_SECRET: "test-session-secret-0123456789abcdef",
    COOKIE_SECRET: "test-cookie-secret-0123456789abcdef",
    ...overrides,
  });
}

@Controller("whoami")
export class WhoAmIController {
  @Get()
  whoami(@CurrentUser() user: unknown) {
    return { user: user ?? null };
  }
}

/** Stands in for Postgres in the tests that run without a database. */
export function fakePrisma() {
  const users = new Map<
    string,
    { id: string; googleId: string; name: string; avatarUrl: string | null }
  >();
  return {
    user: {
      upsert: async ({
        where,
        create,
      }: {
        where: { googleId: string };
        create: { googleId: string; name: string };
      }) => {
        let row = users.get(where.googleId);
        if (!row) {
          row = { id: randomUUID(), avatarUrl: null, ...create };
          users.set(where.googleId, row);
        }
        return row;
      },
      findUnique: async ({ where }: { where: { id: string } }) =>
        [...users.values()].find((row) => row.id === where.id) ?? null,
    },
  };
}

export interface TestApp {
  app: NestExpressApplication;
  close(): Promise<void>;
}

export interface TestAppOptions {
  env?: Env;
  store?: session.Store;
  prisma?: unknown;
  valkeyUrl?: string;
  controllers?: Type[];
}

export async function createTestApp(
  options: TestAppOptions = {},
): Promise<TestApp> {
  const env = options.env ?? testEnv();
  const builder = Test.createTestingModule({
    imports: [AppModule.register(env)],
    controllers: [WhoAmIController, ...(options.controllers ?? [])],
  });
  if (options.prisma)
    builder.overrideProvider(PrismaService).useValue(options.prisma);
  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication<NestExpressApplication>();
  configureApp(app, env, options.store ?? new session.MemoryStore());
  const adapter = options.valkeyUrl ? new RedisIoAdapter(app) : undefined;
  if (adapter && options.valkeyUrl) {
    await adapter.connectToRedis(options.valkeyUrl);
    app.useWebSocketAdapter(adapter);
  }
  await app.init();
  return {
    app,
    async close() {
      await app.close();
      await adapter?.disconnect();
      // passport keeps serializers in a process-wide list; a closed app's would answer for the next one
      const registry = passport as unknown as {
        _serializers: unknown[];
        _deserializers: unknown[];
      };
      registry._serializers.length = 0;
      registry._deserializers.length = 0;
    },
  };
}

/** A valkey-backed instance as main.ts builds it, listening on a free port. */
export async function createClusterNode() {
  const env = testEnv({ TEST_LOGIN: "1" });
  const client = createClient({ url: env.valkeyUrl });
  await client.connect();
  const store = new RedisStore({
    client,
    prefix: "waifu:test:",
    ttl: SESSION_TTL_SECONDS,
  });
  const node = await createTestApp({ env, store, valkeyUrl: env.valkeyUrl });
  await node.app.listen(0);
  const url = await node.app.getUrl();
  return {
    app: node.app,
    url: url.replace("[::1]", "localhost"),
    async close() {
      await node.close();
      await client.close();
    },
  };
}
