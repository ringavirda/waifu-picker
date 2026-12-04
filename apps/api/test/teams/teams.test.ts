import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ServerEvents, type TeamView } from "@waifu-picker/contracts";
import { LiveService } from "../../src/live/live.service.js";
import { PrismaService } from "../../src/prisma/prisma.service.js";
import {
  createTestApp,
  servicesUp,
  testEnv,
  type TestApp,
} from "../support/app.js";
import { browser, OPTIONS, signedIn } from "../support/people.js";

const adminName = `admin-${randomUUID().slice(0, 8)}`;

describe.skipIf(!servicesUp)("teams", () => {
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

  async function createTeam(
    author: Awaited<ReturnType<typeof signedIn>>,
    members = OPTIONS,
  ): Promise<TeamView> {
    const response = await author.agent
      .post("/api/teams")
      .send({ name: `team ${randomUUID()}`.slice(0, 40), members })
      .expect(201);
    return response.body;
  }

  it("anonymous create is 401", async () => {
    const response = await browser(node)
      .post("/api/teams")
      .send({ name: "x", members: OPTIONS });
    expect(response.status).toBe(401);
  });

  it("create needs three distinct agents", async () => {
    const author = await signedIn(node);
    const two = await author.agent
      .post("/api/teams")
      .send({ name: "two", members: ["1011", "1151"] });
    expect(two.status).toBe(400);
    const repeat = await author.agent
      .post("/api/teams")
      .send({ name: "repeat", members: ["1011", "1011", "1151"] });
    expect(repeat.status).toBe(400);
  });

  it("create returns score 0 and emits team:created to teams", async () => {
    const author = await signedIn(node);
    const emit = vi.spyOn(live, "emit");
    const team = await createTeam(author);
    expect(team.id).toMatch(/^[a-z0-9]{8}$/);
    expect(team).toMatchObject({
      score: 0,
      myVote: null,
      note: null,
      members: OPTIONS,
    });
    expect(emit).toHaveBeenCalledWith(
      "teams",
      ServerEvents.teamCreated,
      expect.objectContaining({ id: team.id, score: 0 }),
    );
    emit.mockRestore();
  });

  it("score is the sum of votes", async () => {
    const team = await createTeam(await signedIn(node));
    const [first, second, third] = [
      browser(node),
      browser(node),
      browser(node),
    ];
    const score = async () =>
      (await first.get(`/api/teams/${team.id}`).expect(200)).body.score;
    await first
      .put(`/api/teams/${team.id}/vote`)
      .send({ value: 1 })
      .expect(200);
    await second
      .put(`/api/teams/${team.id}/vote`)
      .send({ value: 1 })
      .expect(200);
    await third
      .put(`/api/teams/${team.id}/vote`)
      .send({ value: -1 })
      .expect(200);
    expect(await score()).toBe(1);
    await third
      .put(`/api/teams/${team.id}/vote`)
      .send({ value: 1 })
      .expect(200);
    expect(await score()).toBe(3);
    await first.delete(`/api/teams/${team.id}/vote`).expect(200);
    expect(await score()).toBe(2);
    const row = await prisma.team.findUniqueOrThrow({ where: { id: team.id } });
    const sum = await prisma.teamVote.aggregate({
      where: { teamId: team.id },
      _sum: { value: true },
    });
    expect(row.score).toBe(sum._sum.value);
  });

  it("parallel switches keep the score", async () => {
    const team = await createTeam(await signedIn(node));
    const voter = browser(node);
    await voter.get(`/api/teams/${team.id}`).expect(200);
    const responses = await Promise.all(
      Array.from({ length: 20 }, (_, i) =>
        voter
          .put(`/api/teams/${team.id}/vote`)
          .send({ value: i % 2 === 0 ? 1 : -1 }),
      ),
    );
    expect(responses.map((response) => response.status)).toEqual(
      Array(20).fill(200),
    );
    const rows = await prisma.teamVote.findMany({
      where: { teamId: team.id },
    });
    const row = await prisma.team.findUniqueOrThrow({ where: { id: team.id } });
    expect(rows.length).toBeLessThanOrEqual(1);
    expect(row.score).toBe(rows[0]?.value ?? 0);
  });

  it("repeating a vote changes nothing", async () => {
    const team = await createTeam(await signedIn(node));
    const voter = browser(node);
    await voter
      .put(`/api/teams/${team.id}/vote`)
      .send({ value: 1 })
      .expect(200);
    const emit = vi.spyOn(live, "emit");
    const again = await voter
      .put(`/api/teams/${team.id}/vote`)
      .send({ value: 1 })
      .expect(200);
    expect(again.body.score).toBe(1);
    await browser(node).delete(`/api/teams/${team.id}/vote`).expect(200);
    expect(emit).not.toHaveBeenCalled();
    emit.mockRestore();
  });

  it("vote emits team:score to teams and team:<id>", async () => {
    const team = await createTeam(await signedIn(node));
    const emit = vi.spyOn(live, "emit");
    await browser(node)
      .put(`/api/teams/${team.id}/vote`)
      .send({ value: -1 })
      .expect(200);
    const payload = { teamId: team.id, score: -1 };
    expect(emit).toHaveBeenCalledWith("teams", ServerEvents.teamScore, payload);
    expect(emit).toHaveBeenCalledWith(
      `team:${team.id}`,
      ServerEvents.teamScore,
      payload,
    );
    emit.mockRestore();
  });

  it("list orders by score, ties newest first", async () => {
    const author = await signedIn(node);
    const user = await prisma.user.findFirstOrThrow({
      where: { googleId: author.googleId },
    });
    const now = Date.now();
    const make = async (id: string, createdAt: Date) =>
      prisma.team.create({
        data: {
          id,
          name: id,
          authorId: user.id,
          createdAt,
          members: {
            create: OPTIONS.map((agentId, position) => ({ agentId, position })),
          },
        },
      });
    const idA = randomUUID().slice(0, 8).replace(/-/g, "a");
    const idB = randomUUID().slice(0, 8).replace(/-/g, "b");
    const a = await make(idA, new Date(now + 60_000));
    const b = await make(idB, new Date(now + 120_000));
    const order = async () =>
      (await browser(node).get("/api/teams").expect(200)).body.map(
        (team: TeamView) => team.id,
      );
    let ids: string[] = await order();
    expect(ids.indexOf(b.id)).toBeLessThan(ids.indexOf(a.id));
    await browser(node)
      .put(`/api/teams/${a.id}/vote`)
      .send({ value: 1 })
      .expect(200);
    ids = await order();
    expect(ids.indexOf(a.id)).toBeLessThan(ids.indexOf(b.id));
  });

  it("myVote follows the voter", async () => {
    const team = await createTeam(await signedIn(node));
    const voter = browser(node);
    await voter
      .put(`/api/teams/${team.id}/vote`)
      .send({ value: 1 })
      .expect(200);
    const one = await voter.get(`/api/teams/${team.id}`);
    expect(one.body.myVote).toBe(1);
    const list = await voter.get("/api/teams");
    expect(list.body.find((row: TeamView) => row.id === team.id).myVote).toBe(
      1,
    );
    const other = browser(node);
    expect((await other.get(`/api/teams/${team.id}`)).body.myVote).toBeNull();
    const otherList = await other.get("/api/teams");
    expect(
      otherList.body.find((row: TeamView) => row.id === team.id).myVote,
    ).toBeNull();
  });

  it("PUT value 2 is 400", async () => {
    const team = await createTeam(await signedIn(node));
    const response = await browser(node)
      .put(`/api/teams/${team.id}/vote`)
      .send({ value: 2 });
    expect(response.status).toBe(400);
  });

  it("vote on a missing team is 404", async () => {
    const response = await browser(node)
      .put("/api/teams/zzzzzzzz/vote")
      .send({ value: 1 });
    expect(response.status).toBe(404);
  });

  it("GET /teams/zzzzzzzz is 404", async () => {
    const response = await browser(node).get("/api/teams/zzzzzzzz");
    expect(response.status).toBe(404);
  });

  it("delete: author, other user, admin, and a poll using the team", async () => {
    const author = await signedIn(node);
    const team = await createTeam(author);
    const other = await createTeam(author, ["1011", "1151", "1301"]);
    await browser(node)
      .put(`/api/teams/${team.id}/vote`)
      .send({ value: 1 })
      .expect(200);
    await author.agent
      .post(`/api/comments/team/${team.id}`)
      .send({ text: "hello" })
      .expect(201);
    const stranger = await signedIn(node);
    await stranger.agent.delete(`/api/teams/${team.id}`).expect(403);
    const poll = await author.agent
      .post("/api/polls")
      .send({
        kind: "team",
        title: `poll ${randomUUID()}`.slice(0, 40),
        options: [team.id, other.id],
      })
      .expect(201);
    await author.agent.delete(`/api/teams/${team.id}`).expect(409);
    await author.agent.delete(`/api/polls/${poll.body.id}`).expect(204);
    const emit = vi.spyOn(live, "emit");
    await author.agent.delete(`/api/teams/${team.id}`).expect(204);
    const payload = { id: team.id };
    expect(emit).toHaveBeenCalledWith(
      "teams",
      ServerEvents.teamDeleted,
      payload,
    );
    expect(emit).toHaveBeenCalledWith(
      `team:${team.id}`,
      ServerEvents.teamDeleted,
      payload,
    );
    emit.mockRestore();
    const where = { teamId: team.id };
    expect(await prisma.teamVote.count({ where })).toBe(0);
    expect(await prisma.teamMember.count({ where })).toBe(0);
    expect(
      await prisma.comment.count({
        where: { targetType: "team", targetId: team.id },
      }),
    ).toBe(0);
    await author.agent.get(`/api/teams/${team.id}`).expect(404);

    const admin = browser(node);
    await admin
      .post("/api/auth/test-login")
      .send({ name: adminName })
      .expect(204);
    await admin.delete(`/api/teams/${other.id}`).expect(204);
  });

  it("comments on a team", async () => {
    const author = await signedIn(node);
    const missing = await author.agent
      .post("/api/comments/team/zzzzzzzz")
      .send({ text: "hi" });
    expect(missing.status).toBe(404);
    const team = await createTeam(author);
    const emit = vi.spyOn(live, "emit");
    const added = await author.agent
      .post(`/api/comments/team/${team.id}`)
      .send({ text: "nice team" })
      .expect(201);
    expect(emit).toHaveBeenCalledWith(
      `team:${team.id}`,
      ServerEvents.commentAdded,
      expect.objectContaining({ id: added.body.id }),
    );
    emit.mockRestore();
  });

  it("like on a team is 404", async () => {
    const team = await createTeam(await signedIn(node));
    const voter = browser(node);
    expect((await voter.get(`/api/likes/team/${team.id}`)).status).toBe(404);
    expect((await voter.put(`/api/likes/team/${team.id}`)).status).toBe(404);
  });

  it("profile lists the user's teams newest first", async () => {
    const author = await signedIn(node);
    const first = await createTeam(author);
    const second = await createTeam(author);
    const me = await author.agent.get("/api/me").expect(200);
    const profile = await browser(node)
      .get(`/api/users/${me.body.user.id}`)
      .expect(200);
    expect(profile.body.teams.map((team: TeamView) => team.id)).toEqual([
      second.id,
      first.id,
    ]);
  });

  it("no voter keys in team responses", async () => {
    const team = await createTeam(await signedIn(node));
    const voter = browser(node);
    const voted = await voter
      .put(`/api/teams/${team.id}/vote`)
      .send({ value: 1 })
      .expect(200);
    const view = await voter.get(`/api/teams/${team.id}`);
    const list = await voter.get("/api/teams");
    for (const response of [voted, view, list]) {
      const text = JSON.stringify(response.body);
      expect(text).not.toMatch(/voterKey|anon:|user:|googleId|test:/);
    }
  });
});
