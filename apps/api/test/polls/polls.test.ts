import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ServerEvents, type PollView } from "@waifu-picker/contracts";
import { LiveService } from "../../src/live/live.service.js";
import { PrismaService } from "../../src/prisma/prisma.service.js";
import { seedPolls } from "../../src/seed/seed-polls.js";
import {
  createTestApp,
  servicesUp,
  testEnv,
  type TestApp,
} from "../support/app.js";
import { browser, OPTIONS, signedIn } from "../support/people.js";

const adminName = `admin-${randomUUID().slice(0, 8)}`;

describe.skipIf(!servicesUp)("polls", () => {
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

  async function createPoll(
    author: Awaited<ReturnType<typeof signedIn>>,
    options = OPTIONS,
  ): Promise<PollView> {
    const response = await author.agent
      .post("/api/polls")
      .send({
        kind: "agent",
        title: `poll ${randomUUID()}`.slice(0, 40),
        options,
      })
      .expect(201);
    return response.body;
  }

  it("anonymous create answers 401", async () => {
    const response = await browser(node)
      .post("/api/polls")
      .send({ kind: "agent", title: "x", options: OPTIONS });
    expect(response.status).toBe(401);
  });

  it("create with one option answers 400", async () => {
    const author = await signedIn(node);
    const response = await author.agent
      .post("/api/polls")
      .send({ kind: "agent", title: "lonely", options: ["1011"] });
    expect(response.status).toBe(400);
  });

  it("parallel second votes: one 201, one 409", async () => {
    const author = await signedIn(node);
    const poll = await createPoll(author);
    const voter = browser(node);
    await voter.get(`/api/polls/${poll.id}`).expect(200);
    const statuses = (
      await Promise.all([
        voter.post(`/api/polls/${poll.id}/votes`).send({ option: "1011" }),
        voter.post(`/api/polls/${poll.id}/votes`).send({ option: "1011" }),
      ])
    )
      .map((response) => response.status)
      .sort();
    expect(statuses).toEqual([201, 409]);
    const after = await voter.get(`/api/polls/${poll.id}`);
    expect(after.body.total).toBe(1);
  });

  it("a signed-in user votes once across two browsers", async () => {
    const author = await signedIn(node);
    const poll = await createPoll(author);
    const voterName = `voter-${randomUUID().slice(0, 8)}`;
    const first = browser(node);
    const second = browser(node);
    await first.post("/api/auth/test-login").send({ name: voterName });
    await second.post("/api/auth/test-login").send({ name: voterName });
    await first
      .post(`/api/polls/${poll.id}/votes`)
      .send({ option: "1011" })
      .expect(201);
    const again = await second
      .post(`/api/polls/${poll.id}/votes`)
      .send({ option: "1151" });
    expect(again.status).toBe(409);
    const seen = await second.get(`/api/polls/${poll.id}`);
    expect(seen.body.myVote).toBe("1011");
  });

  it("a vote for an agent outside the poll answers 400", async () => {
    const author = await signedIn(node);
    const poll = await createPoll(author);
    const response = await browser(node)
      .post(`/api/polls/${poll.id}/votes`)
      .send({ option: "1301" });
    expect(response.status).toBe(400);
  });

  it("responses never contain voter keys", async () => {
    const author = await signedIn(node);
    const poll = await createPoll(author);
    const voter = browser(node);
    const voted = await voter
      .post(`/api/polls/${poll.id}/votes`)
      .send({ option: "1151" })
      .expect(201);
    const view = await voter.get(`/api/polls/${poll.id}`);
    const list = await voter.get("/api/polls");
    for (const response of [voted, view, list]) {
      const text = JSON.stringify(response.body);
      expect(text).not.toMatch(/voterKey|anon:|user:|googleId|test:/);
    }
    expect(view.body.votes).toEqual({ "1011": 0, "1151": 1, "1191": 0 });
  });

  it("a vote emits poll:results to poll:<id>", async () => {
    const author = await signedIn(node);
    const poll = await createPoll(author);
    const emit = vi.spyOn(live, "emit");
    await browser(node)
      .post(`/api/polls/${poll.id}/votes`)
      .send({ option: "1191" })
      .expect(201);
    expect(emit).toHaveBeenCalledWith(
      `poll:${poll.id}`,
      ServerEvents.pollResults,
      { pollId: poll.id, votes: { "1011": 0, "1151": 0, "1191": 1 }, total: 1 },
    );
    emit.mockRestore();
  });

  it("create emits poll:created to polls", async () => {
    const author = await signedIn(node);
    const emit = vi.spyOn(live, "emit");
    const poll = await createPoll(author);
    expect(poll.id).toMatch(/^[a-z0-9]{8}$/);
    expect(emit).toHaveBeenCalledWith(
      "polls",
      ServerEvents.pollCreated,
      expect.objectContaining({ id: poll.id, total: 0 }),
    );
    emit.mockRestore();
  });

  it("delete by another user 403, by admin 204, removes its likes and comments", async () => {
    const author = await signedIn(node);
    const other = await signedIn(node);
    const poll = await createPoll(author);
    await browser(node).put(`/api/likes/poll/${poll.id}`).expect(200);
    await prisma.comment.create({
      data: {
        targetType: "poll",
        targetId: poll.id,
        authorId: poll.author.id,
        text: "hello",
      },
    });
    const refused = await other.agent.delete(`/api/polls/${poll.id}`);
    expect(refused.status).toBe(403);

    const boss = browser(node);
    await boss
      .post("/api/auth/test-login")
      .send({ name: adminName })
      .expect(204);
    const done = await boss.delete(`/api/polls/${poll.id}`);
    expect(done.status).toBe(204);
    expect(
      await prisma.like.count({
        where: { targetType: "poll", targetId: poll.id },
      }),
    ).toBe(0);
    expect(
      await prisma.comment.count({
        where: { targetType: "poll", targetId: poll.id },
      }),
    ).toBe(0);
    await other.agent.get(`/api/polls/${poll.id}`).expect(404);
  });

  async function makeTeam(authorId: string, name: string, members: string[]) {
    const id = randomUUID().slice(0, 8).replace(/-/g, "a");
    await prisma.team.create({
      data: {
        id,
        name,
        authorId,
        members: {
          create: members.map((agentId, position) => ({ agentId, position })),
        },
      },
    });
    return id;
  }

  async function twoTeams(author: Awaited<ReturnType<typeof signedIn>>) {
    const { id: authorId } = await prisma.user.findUniqueOrThrow({
      where: { googleId: author.googleId },
    });
    const first = await makeTeam(authorId, "Alpha", ["1011", "1151", "1191"]);
    const second = await makeTeam(authorId, "Beta", ["1021", "1141", "1181"]);
    return { first, second };
  }

  it("agent poll payload keeps its shape", async () => {
    const author = await signedIn(node);
    const poll = await createPoll(author);
    const view = await browser(node).get(`/api/polls/${poll.id}`).expect(200);
    expect(Object.keys(view.body).sort()).toEqual([
      "author",
      "createdAt",
      "description",
      "id",
      "kind",
      "myVote",
      "options",
      "teams",
      "title",
      "total",
      "votes",
    ]);
    expect(view.body.kind).toBe("agent");
    expect(view.body.teams).toEqual([]);
    expect(view.body.options).toEqual(OPTIONS);
  });

  it("old vote body is 400", async () => {
    const author = await signedIn(node);
    const poll = await createPoll(author);
    const response = await browser(node)
      .post(`/api/polls/${poll.id}/votes`)
      .send({ agentId: "1011" });
    expect(response.status).toBe(400);
    expect(response.body.message).not.toBe("Not an option of this poll");
  });

  it("creates a team poll carrying its teams", async () => {
    const author = await signedIn(node);
    const { first, second } = await twoTeams(author);
    const response = await author.agent
      .post("/api/polls")
      .send({ kind: "team", title: "teams", options: [second, first] })
      .expect(201);
    expect(response.body.kind).toBe("team");
    expect(response.body.options).toEqual([second, first]);
    expect(response.body.teams).toEqual([
      { id: second, name: "Beta", members: ["1021", "1141", "1181"] },
      { id: first, name: "Alpha", members: ["1011", "1151", "1191"] },
    ]);
    expect(response.body.votes).toEqual({ [first]: 0, [second]: 0 });
  });

  it("team poll with a missing team is 400", async () => {
    const author = await signedIn(node);
    const { first } = await twoTeams(author);
    const response = await author.agent
      .post("/api/polls")
      .send({ kind: "team", title: "teams", options: [first, "nosuch00"] });
    expect(response.status).toBe(400);
  });

  it("votes in a team poll by team id", async () => {
    const author = await signedIn(node);
    const { first, second } = await twoTeams(author);
    const poll = await author.agent
      .post("/api/polls")
      .send({ kind: "team", title: "teams", options: [first, second] })
      .expect(201);
    const emit = vi.spyOn(live, "emit");
    const voted = await browser(node)
      .post(`/api/polls/${poll.body.id}/votes`)
      .send({ option: first })
      .expect(201);
    expect(voted.body.myVote).toBe(first);
    expect(emit).toHaveBeenCalledWith(
      `poll:${poll.body.id}`,
      ServerEvents.pollResults,
      { pollId: poll.body.id, votes: { [first]: 1, [second]: 0 }, total: 1 },
    );
    emit.mockRestore();
  });

  it("seed twice leaves two seed polls", async () => {
    await seedPolls(prisma);
    await seedPolls(prisma);
    const seeded = await prisma.poll.findMany({
      where: { author: { googleId: "seed" } },
      include: { options: true },
    });
    expect(seeded.map((poll) => poll.id).sort()).toEqual([
      "seed0001",
      "seed0002",
    ]);
    expect(seeded.every((poll) => poll.options.length >= 2)).toBe(true);
  });

  it("a starter poll deleted after seeding stays deleted", async () => {
    await seedPolls(prisma);
    await prisma.poll.delete({ where: { id: "seed0001" } });
    await seedPolls(prisma);
    expect(
      await prisma.poll.findUnique({ where: { id: "seed0001" } }),
    ).toBeNull();
  });
});
