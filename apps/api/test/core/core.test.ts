import { hostname } from "node:os";
import { randomInt } from "node:crypto";
import { io } from "socket.io-client";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import {
  ClientEvents,
  ServerEvents,
  type LikesChanged,
} from "@waifu-picker/contracts";
import { LiveService } from "../../src/live/live.service.js";
import {
  fakePrisma,
  createClusterNode,
  createTestApp,
  servicesUp,
  testEnv,
} from "../support/app.js";

const open: Array<() => Promise<void>> = [];
afterEach(async () => {
  await Promise.all(open.splice(0).map((close) => close()));
});

async function start(options: Parameters<typeof createTestApp>[0] = {}) {
  const node = await createTestApp({ prisma: fakePrisma(), ...options });
  open.push(node.close);
  return node;
}

function cookieLines(response: request.Response, name: string): string[] {
  return (
    (response.headers["set-cookie"] as unknown as string[] | undefined) ?? []
  ).filter((line) => line.startsWith(`${name}=`));
}

describe("api core", () => {
  it("health names the instance", async () => {
    const { app } = await start();
    const response = await request(app.getHttpServer()).get("/api/health");
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: "ok", instance: hostname() });
  });

  it("start refuses TEST_LOGIN on an https PUBLIC_URL", () => {
    expect(() =>
      testEnv({ PUBLIC_URL: "https://waifu.example.org", TEST_LOGIN: "1" }),
    ).toThrow(/TEST_LOGIN/);
  });

  it("start refuses TEST_LOGIN on an upper-case HTTPS PUBLIC_URL", () => {
    expect(() =>
      testEnv({ PUBLIC_URL: "HTTPS://waifu.example.org", TEST_LOGIN: "1" }),
    ).toThrow(/TEST_LOGIN/);
  });

  it("start refuses a local-only secret on an https PUBLIC_URL", () => {
    const strong = "x".repeat(40);
    const https = "https://waifu.example.org";
    expect(() =>
      testEnv({
        PUBLIC_URL: https,
        SESSION_SECRET: `local-only-${strong}`,
        COOKIE_SECRET: strong,
      }),
    ).toThrow(/SESSION_SECRET/);
    expect(() =>
      testEnv({
        PUBLIC_URL: https,
        SESSION_SECRET: strong,
        COOKIE_SECRET: "short",
      }),
    ).toThrow(/COOKIE_SECRET/);
    expect(
      testEnv({
        PUBLIC_URL: https,
        SESSION_SECRET: strong,
        COOKIE_SECRET: strong,
      }).publicUrl,
    ).toBe(https);
  });

  it("test login is 404 without TEST_LOGIN", async () => {
    const { app } = await start();
    const response = await request(app.getHttpServer())
      .post("/api/auth/test-login")
      .send({ name: "rarity" });
    expect(response.status).toBe(404);
  });

  it("voter cookie is signed, httpOnly and lax", async () => {
    const { app } = await start();
    const response = await request(app.getHttpServer()).get("/api/health");
    const [line] = cookieLines(response, "waifu.voter");
    expect(line).toMatch(
      /^waifu\.voter=s%3Aanon%3A[0-9a-f-]{36}\.[A-Za-z0-9%+/_-]+;/,
    );
    expect(line).toContain("HttpOnly");
    expect(line).toContain("SameSite=Lax");
    expect(line).not.toContain("Secure");
  });

  it("a tampered voter cookie gets a new key", async () => {
    const { app } = await start();
    const first = await request(app.getHttpServer()).get("/api/health");
    const [issued] = cookieLines(first, "waifu.voter");
    const value = issued.split(";")[0].slice("waifu.voter=".length);
    const tampered = `${value.slice(0, -2)}${value.endsWith("AA") ? "BB" : "AA"}`;

    const kept = await request(app.getHttpServer())
      .get("/api/health")
      .set("Cookie", `waifu.voter=${value}`);
    expect(cookieLines(kept, "waifu.voter")).toEqual([]);

    const replaced = await request(app.getHttpServer())
      .get("/api/health")
      .set("Cookie", `waifu.voter=${tampered}`);
    const [fresh] = cookieLines(replaced, "waifu.voter");
    expect(fresh).toBeDefined();
    expect(fresh.split(";")[0]).not.toBe(`waifu.voter=${tampered}`);
    expect(fresh.split(";")[0]).not.toBe(`waifu.voter=${value}`);
  });

  it("secure cookie only over https", async () => {
    const { app } = await start({ env: testEnv({ TEST_LOGIN: "1" }) });
    const login = (proto?: string) => {
      const call = request(app.getHttpServer())
        .post("/api/auth/test-login")
        .send({ name: "applejack" });
      return proto ? call.set("X-Forwarded-Proto", proto) : call;
    };

    const plain = await login();
    expect(plain.status).toBe(204);
    for (const name of ["waifu.sid", "waifu.voter"]) {
      const [line] = cookieLines(plain, name);
      expect(line, name).toBeDefined();
      expect(line, name).not.toContain("Secure");
    }

    const secure = await login("https");
    expect(secure.status).toBe(204);
    for (const name of ["waifu.sid", "waifu.voter"]) {
      const [line] = cookieLines(secure, name);
      expect(line, name).toBeDefined();
      expect(line, name).toContain("Secure");
    }
  });

  describe.skipIf(!servicesUp)("with Postgres and valkey", () => {
    let nodes: Array<Awaited<ReturnType<typeof createClusterNode>>> = [];
    afterEach(async () => {
      await Promise.all(nodes.map((node) => node.close()));
      nodes = [];
    });
    const startNodes = async () => {
      nodes = [await createClusterNode(), await createClusterNode()];
      return nodes;
    };

    it("session made on one instance is seen by another", async () => {
      const [a, b] = await startNodes();
      const name = `pinkie${randomInt(1e9)}`;
      const login = await request(a.app.getHttpServer())
        .post("/api/auth/test-login")
        .send({ name });
      expect(login.status).toBe(204);
      const cookie = cookieLines(login, "waifu.sid")[0].split(";")[0];
      const seen = await request(b.app.getHttpServer())
        .get("/api/whoami")
        .set("Cookie", cookie);
      expect(seen.body.user.name).toBe(name);
    });

    it("an event emitted on one instance reaches a socket on the other", async () => {
      const [a, b] = await startNodes();
      const room = `poll:${randomInt(36 ** 7, 36 ** 8).toString(36)}`;
      const socket = io(b.url, { transports: ["websocket"] });
      open.push(async () => void socket.close());
      const received = new Promise<LikesChanged>((resolve) =>
        socket.on(ServerEvents.likesChanged, resolve),
      );
      expect(await socket.emitWithAck(ClientEvents.join, room)).toBe(true);
      const payload = {
        target: { type: "poll" as const, id: room.slice(5) },
        count: 3,
      };
      a.app.get(LiveService).emit(room, ServerEvents.likesChanged, payload);
      expect(await received).toEqual(payload);
    });

    it("join ignores a room outside ROOM_PATTERN", async () => {
      const [a] = await startNodes();
      const socket = io(a.url, { transports: ["websocket"] });
      open.push(async () => void socket.close());
      const received: LikesChanged[] = [];
      socket.on(ServerEvents.likesChanged, (payload: LikesChanged) =>
        received.push(payload),
      );
      expect(await socket.emitWithAck(ClientEvents.join, "secret-room")).toBe(
        false,
      );
      expect(await socket.emitWithAck(ClientEvents.join, "agent:1091")).toBe(
        true,
      );
      const live = a.app.get(LiveService);
      live.emit("secret-room", ServerEvents.likesChanged, {
        target: { type: "agent", id: "0000" },
        count: 1,
      });
      live.emit("agent:1091", ServerEvents.likesChanged, {
        target: { type: "agent", id: "1091" },
        count: 2,
      });
      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(received).toEqual([
        { target: { type: "agent", id: "1091" }, count: 2 },
      ]);
    });
  });
});
