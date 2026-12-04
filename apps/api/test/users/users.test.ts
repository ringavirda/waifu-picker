import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterEach, describe, expect, it } from "vitest";
import { PrismaService } from "../../src/prisma/prisma.service.js";
import { createTestApp, servicesUp } from "../support/app.js";

const open: Array<() => Promise<void>> = [];
afterEach(async () => {
  await Promise.all(open.splice(0).map((close) => close()));
});

describe.skipIf(!servicesUp)("with Postgres", () => {
  it("profile lists the user's polls; unknown user 404", async () => {
    const node = await createTestApp();
    open.push(node.close);
    const prisma = node.app.get(PrismaService);
    const tag = randomUUID().slice(0, 4);
    const user = await prisma.user.create({
      data: { googleId: `test:profile-${tag}`, name: `Applejack ${tag}` },
    });
    const pollId = (n: number) => `${tag}${n}`.padEnd(8, "0").slice(0, 8);
    for (const n of [1, 2]) {
      await prisma.poll.create({
        data: {
          id: pollId(n),
          title: `Best pony ${n}`,
          authorId: user.id,
          createdAt: new Date(Date.UTC(2026, 11, n)),
          options: {
            create: [
              { targetType: "agent", targetId: "1011", position: 0 },
              { targetType: "agent", targetId: "1021", position: 1 },
            ],
          },
        },
      });
    }
    await prisma.comment.create({
      data: {
        targetType: "agent",
        targetId: "1011",
        authorId: user.id,
        text: "Yee-haw",
      },
    });

    const response = await request(node.app.getHttpServer()).get(
      `/api/users/${user.id}`,
    );
    expect(response.status).toBe(200);
    expect(response.body.user).toEqual({
      id: user.id,
      name: `Applejack ${tag}`,
      avatarUrl: null,
    });
    expect(response.body.polls.map((poll: { id: string }) => poll.id)).toEqual([
      pollId(2),
      pollId(1),
    ]);
    expect(response.body.polls[0]).toMatchObject({
      options: ["1011", "1021"],
      total: 0,
    });
    expect(response.body.comments).toHaveLength(1);
    expect(response.body.comments[0]).toMatchObject({
      target: { type: "agent", id: "1011" },
      text: "Yee-haw",
    });

    const missing = await request(node.app.getHttpServer()).get(
      `/api/users/${randomUUID()}`,
    );
    expect(missing.status).toBe(404);
    const malformed = await request(node.app.getHttpServer()).get(
      "/api/users/not-a-uuid",
    );
    expect(malformed.status).toBe(404);
  });
});
