import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { AuthService, safeReturnTo } from "../../src/auth/auth.service.js";
import { GoogleStrategy } from "../../src/auth/google.strategy.js";
import type { PrismaService } from "../../src/prisma/prisma.service.js";
import { createTestApp, fakePrisma, testEnv } from "../support/app.js";

const open: Array<() => Promise<void>> = [];
afterEach(async () => {
  await Promise.all(open.splice(0).map((close) => close()));
});

async function start(options: Parameters<typeof createTestApp>[0] = {}) {
  const node = await createTestApp({ prisma: fakePrisma(), ...options });
  open.push(node.close);
  return node;
}

const withGoogle = {
  GOOGLE_CLIENT_ID: "fake-client-id",
  GOOGLE_CLIENT_SECRET: "fake-client-secret",
};

function redirectUri(response: request.Response): string | null {
  return new URL(response.headers.location).searchParams.get("redirect_uri");
}

describe("auth", () => {
  it("google login answers 503 when not configured", async () => {
    const { app } = await start();
    const response = await request(app.getHttpServer()).get("/api/auth/google");
    expect(response.status).toBe(503);
    expect(response.body.message).toBe(
      "Login is not configured on this server",
    );
  });

  it("redirect_uri follows Host and forwarded proto", async () => {
    const { app } = await start({ env: testEnv(withGoogle) });
    const local = await request(app.getHttpServer())
      .get("/api/auth/google")
      .set("Host", "localhost:18400");
    expect(local.status).toBe(302);
    expect(local.headers.location).toContain("accounts.google.com");
    expect(redirectUri(local)).toBe(
      "http://localhost:18400/api/auth/google/callback",
    );

    const live = await request(app.getHttpServer())
      .get("/api/auth/google")
      .set("Host", "waifu.example.org")
      .set("X-Forwarded-Proto", "https");
    expect(redirectUri(live)).toBe(
      "https://waifu.example.org/api/auth/google/callback",
    );
  });

  it("returnTo //evil.example falls back to /", () => {
    expect(safeReturnTo("//evil.example")).toBe("/");
    expect(safeReturnTo("https://evil.example")).toBe("/");
    expect(safeReturnTo("/polls/k3x9q2ab?x=1")).toBe("/polls/k3x9q2ab?x=1");
  });

  it("returnTo /\\evil.example falls back to /", () => {
    expect(safeReturnTo("/\\evil.example")).toBe("/");
    expect(safeReturnTo("/ok\\evil")).toBe("/");
    expect(safeReturnTo("/ok\nSet-Cookie: x=1")).toBe("/");
  });

  it("validate upserts by googleId and updates the name", async () => {
    const rows = new Map<
      string,
      { id: string; googleId: string; name: string; avatarUrl: string | null }
    >();
    const prisma = {
      user: {
        upsert: async ({ where, update, create }: any) => {
          const row = rows.get(where.googleId);
          if (row) return Object.assign(row, update);
          const made = { id: randomUUID(), ...create };
          rows.set(where.googleId, made);
          return made;
        },
      },
    } as unknown as PrismaService;
    const service = new AuthService(prisma, testEnv());
    const first = await service.validate({
      id: "g1",
      displayName: "Fluttershy",
    });
    const second = await service.validate({
      id: "g1",
      displayName: "Fluttershy Yay",
      photos: [{ value: "https://example.org/a.png" }],
    });
    expect(second.id).toBe(first.id);
    expect(second.name).toBe("Fluttershy Yay");
    expect(second.avatarUrl).toBe("https://example.org/a.png");
    expect(rows.size).toBe(1);
  });

  it("google callback signs the user in", async () => {
    const { app } = await start({ env: testEnv(withGoogle) });
    const strategy = app.get(GoogleStrategy) as unknown as {
      _oauth2: { getOAuthAccessToken: unknown };
      userProfile: unknown;
    };
    strategy._oauth2.getOAuthAccessToken = (
      _code: string,
      _params: unknown,
      done: (
        error: null,
        access: string,
        refresh: string,
        extra: object,
      ) => void,
    ) => done(null, "access", "refresh", {});
    strategy.userProfile = (
      _token: string,
      done: (error: null, profile: object) => void,
    ) => done(null, { id: "g-applejack", displayName: "Applejack" });

    const agent = request.agent(app.getHttpServer());
    const start302 = await agent.get("/api/auth/google?returnTo=/polls");
    const state = new URL(start302.headers.location).searchParams.get("state");
    const callback = await agent.get(
      `/api/auth/google/callback?code=x&state=${state}`,
    );
    expect(callback.status).toBe(302);
    expect(callback.headers.location).toBe("/polls");
    const me = await agent.get("/api/me");
    expect(me.body.user.name).toBe("Applejack");
  });

  it("me is null with loginEnabled false for a stranger", async () => {
    const { app } = await start();
    const response = await request(app.getHttpServer()).get("/api/me");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ user: null, loginEnabled: false });
  });

  it("logout ends the session", async () => {
    const { app } = await start({ env: testEnv({ TEST_LOGIN: "1" }) });
    const login = await request(app.getHttpServer())
      .post("/api/auth/test-login")
      .send({ name: "rarity" })
      .expect(204);
    const [sid] = (login.headers["set-cookie"] as unknown as string[])
      .filter((line) => line.startsWith("waifu.sid="))
      .map((line) => line.split(";")[0]);
    const me = () =>
      request(app.getHttpServer()).get("/api/me").set("Cookie", sid);
    expect((await me()).body.user.name).toBe("rarity");

    await request(app.getHttpServer())
      .post("/api/auth/logout")
      .set("Cookie", sid)
      .expect(204);
    expect((await me()).body.user).toBeNull();
  });

  it("admin comes from ADMIN_GOOGLE_IDS", async () => {
    const { app } = await start({
      env: testEnv({
        TEST_LOGIN: "1",
        ADMIN_GOOGLE_IDS: " nobody, test:boss ",
      }),
    });
    const isAdmin = async (name: string) => {
      const agent = request.agent(app.getHttpServer());
      await agent.post("/api/auth/test-login").send({ name }).expect(204);
      return (await agent.get("/api/me")).body.user.isAdmin;
    };
    expect(await isAdmin("boss")).toBe(true);
    expect(await isAdmin("minion")).toBe(false);
  });
});
