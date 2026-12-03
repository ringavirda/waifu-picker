import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ServerEvents } from "@waifu-picker/contracts";
import { LiveService } from "../../src/live/live.service.js";
import { PrismaService } from "../../src/prisma/prisma.service.js";
import {
  createTestApp,
  servicesUp,
  testEnv,
  type TestApp,
} from "../support/app.js";
import { browser, signedIn } from "../support/people.js";

const adminName = `admin-${randomUUID().slice(0, 8)}`;

describe.skipIf(!servicesUp)("comments", () => {
  let node: TestApp;
  let prisma: PrismaService;
  let live: LiveService;

  beforeAll(async () => {
    node = await createTestApp({
      env: testEnv({
        TEST_LOGIN: "1",
        ADMIN_GOOGLE_IDS: `test:${adminName}`,
      }),
    });
    prisma = node.app.get(PrismaService);
    live = node.app.get(LiveService);
  });

  afterAll(async () => {
    await node.close();
  });

  const freshAgent = () => String(400000 + Math.floor(Math.random() * 99999));

  it("anonymous comment answers 401", async () => {
    const response = await browser(node)
      .post(`/api/comments/agent/${freshAgent()}`)
      .send({ text: "hello" });
    expect(response.status).toBe(401);
  });

  it("1001 characters answers 400, blank answers 400", async () => {
    const author = await signedIn(node);
    const path = `/api/comments/agent/${freshAgent()}`;
    const long = await author.agent.post(path).send({ text: "x".repeat(1001) });
    const blank = await author.agent.post(path).send({ text: "   " });
    const exact = await author.agent
      .post(path)
      .send({ text: "x".repeat(1000) });
    expect([long.status, blank.status, exact.status]).toEqual([400, 400, 201]);
  });

  it("a comment emits comment:added to the target room", async () => {
    const author = await signedIn(node);
    const id = freshAgent();
    const emit = vi.spyOn(live, "emit");
    const response = await author.agent
      .post(`/api/comments/agent/${id}`)
      .send({ text: "  Ice and stun  " })
      .expect(201);
    expect(response.body).toMatchObject({
      target: { type: "agent", id },
      text: "Ice and stun",
      author: { name: author.name },
    });
    expect(emit).toHaveBeenCalledWith(
      `agent:${id}`,
      ServerEvents.commentAdded,
      response.body,
    );
    emit.mockRestore();
  });

  it("delete by another user 403, by the author 204, by admin 204", async () => {
    const author = await signedIn(node);
    const other = await signedIn(node);
    const admin = browser(node);
    await admin.post("/api/auth/test-login").send({ name: adminName });
    const id = freshAgent();
    const post = async () =>
      (
        await author.agent
          .post(`/api/comments/agent/${id}`)
          .send({ text: "mine" })
          .expect(201)
      ).body.id as string;
    const first = await post();
    expect((await other.agent.delete(`/api/comments/${first}`)).status).toBe(
      403,
    );
    expect((await browser(node).delete(`/api/comments/${first}`)).status).toBe(
      401,
    );
    const emit = vi.spyOn(live, "emit");
    expect((await author.agent.delete(`/api/comments/${first}`)).status).toBe(
      204,
    );
    expect(emit).toHaveBeenCalledWith(
      `agent:${id}`,
      ServerEvents.commentDeleted,
      { target: { type: "agent", id }, id: first },
    );
    emit.mockRestore();
    expect((await author.agent.delete(`/api/comments/${first}`)).status).toBe(
      404,
    );
    const second = await post();
    expect((await admin.delete(`/api/comments/${second}`)).status).toBe(204);
    const left = await browser(node).get(`/api/comments/agent/${id}`);
    expect(left.body).toEqual([]);
  });

  it("list is newest first and stops at 50", async () => {
    const author = await signedIn(node);
    const user = await prisma.user.findFirstOrThrow({
      where: { googleId: author.googleId },
    });
    const id = freshAgent();
    await prisma.comment.createMany({
      data: Array.from({ length: 55 }, (_, n) => ({
        targetType: "agent" as const,
        targetId: id,
        authorId: user.id,
        text: `note ${n}`,
        createdAt: new Date(Date.UTC(2026, 11, 1, 0, 0, n)),
      })),
    });
    const response = await browser(node).get(`/api/comments/agent/${id}`);
    expect(response.body).toHaveLength(50);
    expect(response.body[0].text).toBe("note 54");
    expect(response.body[49].text).toBe("note 5");
    expect(JSON.stringify(response.body)).not.toMatch(/googleId|test:/);
  });

  it("profile shows the user's last comments", async () => {
    const author = await signedIn(node);
    const user = await prisma.user.findFirstOrThrow({
      where: { googleId: author.googleId },
    });
    const id = freshAgent();
    await prisma.comment.createMany({
      data: Array.from({ length: 22 }, (_, n) => ({
        targetType: "agent" as const,
        targetId: id,
        authorId: user.id,
        text: `note ${n}`,
        createdAt: new Date(Date.UTC(2026, 11, 1, 0, 0, n)),
      })),
    });
    const response = await browser(node).get(`/api/users/${user.id}`);
    expect(response.body.comments).toHaveLength(20);
    expect(response.body.comments[0]).toMatchObject({
      text: "note 21",
      target: { type: "agent", id },
    });
    expect(response.body.comments[19].text).toBe("note 2");
  });
});
