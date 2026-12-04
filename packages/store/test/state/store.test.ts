import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type {
  CommentView,
  PollView,
  TeamSummary,
  TeamView,
} from "@waifu-picker/contracts";
import {
  authApi,
  commentsApi,
  createAppStore,
  holdRoom,
  likesApi,
  pollsApi,
  sortTeams,
  teamsApi,
  type LiveSocket,
} from "../../src/index.js";

type Handler = (...args: any[]) => void;

class FakeSocket implements LiveSocket {
  connected = true;
  emitted: unknown[][] = [];
  private handlers = new Map<string, Set<Handler>>();

  on(event: string, handler: Handler) {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set());
    this.handlers.get(event)!.add(handler);
  }
  off(event: string, handler: Handler) {
    this.handlers.get(event)?.delete(handler);
  }
  emit(event: string, ...args: unknown[]) {
    this.emitted.push([event, ...args]);
  }
  trigger(event: string, ...args: unknown[]) {
    for (const handler of [...(this.handlers.get(event) ?? [])])
      handler(...args);
  }
  joins(room: string) {
    return this.emitted.filter(
      ([event, name]) => event === "room:join" && name === room,
    ).length;
  }
  leaves(room: string) {
    return this.emitted.filter(
      ([event, name]) => event === "room:leave" && name === room,
    ).length;
  }
}

const author = { id: "u1", name: "Anby", avatarUrl: null };
const pollView = (votes: Record<string, number>, total: number): PollView => ({
  id: "ab12cd34",
  title: "Best",
  author,
  kind: "agent",
  options: ["1011", "1021"],
  teams: [],
  total,
  createdAt: "2026-12-03T10:00:00.000Z",
  description: null,
  votes,
  myVote: "1011",
});
const teamView = (
  id: string,
  score: number,
  createdAt = "2026-12-03T10:00:00.000Z",
): TeamView => ({
  id,
  name: `Team ${id}`,
  note: null,
  author,
  members: ["1011", "1021", "1031"],
  score,
  createdAt,
  myVote: null,
});
const listedTeams = (store: ReturnType<typeof setup>["store"]) =>
  teamsApi.endpoints.listTeams.select()(store.getState()).data;
const comment = (id: string, text: string): CommentView => ({
  id,
  target: { type: "agent", id: "1011" },
  author,
  text,
  createdAt: "2026-12-03T10:00:00.000Z",
});

let routes: Record<string, (init: { method: string; body: string }) => unknown>;
let requests: string[];

beforeEach(() => {
  requests = [];
  routes = {};
  vi.stubGlobal(
    "fetch",
    vi.fn(async (request: Request) => {
      const url = new URL(request.url);
      requests.push(`${request.method} ${request.url}`);
      const route = routes[`${request.method} ${url.pathname}`];
      if (!route) return new Response("{}", { status: 404 });
      const body = await request.text();
      return new Response(
        JSON.stringify(route({ method: request.method, body }) ?? null),
        {
          status: 200,
          headers: { "content-type": "application/json" },
        },
      );
    }),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const setup = () => {
  const socket = new FakeSocket();
  const store = createAppStore({ baseUrl: "http://api.test", socket });
  return { socket, store };
};

describe("live rooms", () => {
  it("rooms are counted: leaving one watcher keeps the room", () => {
    const socket = new FakeSocket();
    const first = holdRoom(socket, "agent:1011", () => {});
    const second = holdRoom(socket, "agent:1011", () => {});
    expect(socket.joins("agent:1011")).toBe(1);
    first();
    expect(socket.leaves("agent:1011")).toBe(0);
    second();
    expect(socket.leaves("agent:1011")).toBe(1);
  });

  it("rejoins held rooms on connect and refetches", async () => {
    routes["GET /api/polls/ab12cd34"] = () => pollView({ "1011": 1 }, 1);
    const { socket, store } = setup();
    const sub = store.dispatch(pollsApi.endpoints.getPoll.initiate("ab12cd34"));
    await sub;
    await vi.waitFor(() => expect(socket.joins("poll:ab12cd34")).toBe(1));
    expect(requests).toHaveLength(1);

    socket.trigger("connect");
    expect(socket.joins("poll:ab12cd34")).toBe(2);
    await vi.waitFor(() => expect(requests).toHaveLength(2));
    sub.unsubscribe();
  });

  it("the first connect of a fresh socket does not refetch", async () => {
    routes["GET /api/polls/ab12cd34"] = () => pollView({ "1011": 1 }, 1);
    const { socket, store } = setup();
    socket.connected = false;
    const sub = store.dispatch(pollsApi.endpoints.getPoll.initiate("ab12cd34"));
    await sub;
    socket.trigger("connect");
    expect(socket.joins("poll:ab12cd34")).toBe(1);
    socket.trigger("connect");
    await vi.waitFor(() => expect(requests).toHaveLength(2));
    expect(socket.joins("poll:ab12cd34")).toBe(2);
    sub.unsubscribe();
  });
});

describe("live updates", () => {
  it("poll:results updates the open poll", async () => {
    routes["GET /api/polls/ab12cd34"] = () =>
      pollView({ "1011": 1, "1021": 0 }, 1);
    const { socket, store } = setup();
    const sub = store.dispatch(pollsApi.endpoints.getPoll.initiate("ab12cd34"));
    await sub;
    await vi.waitFor(() => expect(socket.joins("poll:ab12cd34")).toBe(1));

    socket.trigger("poll:results", {
      pollId: "ab12cd34",
      votes: { "1011": 1, "1021": 4 },
      total: 5,
    });
    const poll = pollsApi.endpoints.getPoll.select("ab12cd34")(
      store.getState(),
    ).data;
    expect(poll?.votes).toEqual({ "1011": 1, "1021": 4 });
    expect(poll?.total).toBe(5);
    expect(poll?.myVote).toBe("1011");
    sub.unsubscribe();
  });

  it("likes:changed updates the count and keeps liked", async () => {
    routes["GET /api/likes/agent/1011"] = () => ({ count: 2, liked: true });
    const { socket, store } = setup();
    const target = { type: "agent", id: "1011" } as const;
    const sub = store.dispatch(likesApi.endpoints.getLikes.initiate(target));
    await sub;
    await vi.waitFor(() => expect(socket.joins("agent:1011")).toBe(1));

    socket.trigger("likes:changed", { target, count: 7 });
    expect(
      likesApi.endpoints.getLikes.select(target)(store.getState()).data,
    ).toEqual({ count: 7, liked: true });
    sub.unsubscribe();
  });

  it("comment:added after the POST shows the comment once", async () => {
    routes["GET /api/comments/agent/1011"] = () => [];
    routes["POST /api/comments/agent/1011"] = ({ body }) =>
      comment("c1", JSON.parse(body).text);
    const { socket, store } = setup();
    const target = { type: "agent", id: "1011" } as const;
    const sub = store.dispatch(
      commentsApi.endpoints.getComments.initiate(target),
    );
    await sub;
    await vi.waitFor(() => expect(socket.joins("agent:1011")).toBe(1));

    await store.dispatch(
      commentsApi.endpoints.addComment.initiate({ target, text: "Hello" }),
    );
    socket.trigger("comment:added", comment("c1", "Hello"));
    const list = commentsApi.endpoints.getComments.select(target)(
      store.getState(),
    ).data;
    expect(list?.map((c) => c.id)).toEqual(["c1"]);
    sub.unsubscribe();
  });

  it("comment:deleted removes it", async () => {
    routes["GET /api/comments/agent/1011"] = () => [
      comment("c2", "Two"),
      comment("c1", "One"),
    ];
    const { socket, store } = setup();
    const target = { type: "agent", id: "1011" } as const;
    const sub = store.dispatch(
      commentsApi.endpoints.getComments.initiate(target),
    );
    await sub;
    await vi.waitFor(() => expect(socket.joins("agent:1011")).toBe(1));

    socket.trigger("comment:deleted", { target, id: "c2" });
    const list = commentsApi.endpoints.getComments.select(target)(
      store.getState(),
    ).data;
    expect(list?.map((c) => c.id)).toEqual(["c1"]);
    sub.unsubscribe();
  });
});

describe("requests and session", () => {
  it("baseUrl comes from the env", async () => {
    routes["GET /api/me"] = () => ({ user: null, loginEnabled: true });
    const socket = new FakeSocket();
    const store = createAppStore({ baseUrl: "http://other.test:9000", socket });
    await store.dispatch(authApi.endpoints.getMe.initiate());
    expect(requests).toEqual(["GET http://other.test:9000/api/me"]);
  });

  it("getMe fills the session slice", async () => {
    routes["GET /api/me"] = () => ({
      user: { ...author, isAdmin: false },
      loginEnabled: true,
    });
    const { store } = setup();
    await store.dispatch(authApi.endpoints.getMe.initiate());
    expect(store.getState().session).toEqual({
      user: { ...author, isAdmin: false },
      loginEnabled: true,
      loaded: true,
    });
  });

  it("logout clears it", async () => {
    routes["GET /api/me"] = () => ({
      user: { ...author, isAdmin: false },
      loginEnabled: true,
    });
    routes["POST /api/auth/logout"] = () => null;
    const { store } = setup();
    await store.dispatch(authApi.endpoints.getMe.initiate());
    await store.dispatch(authApi.endpoints.logout.initiate());
    expect(store.getState().session.user).toBeNull();
    expect(
      authApi.endpoints.getMe.select()(store.getState()).data?.user,
    ).toBeNull();
  });

  it("logout refetches the open poll and likes", async () => {
    routes["POST /api/auth/logout"] = () => null;
    routes["GET /api/polls/ab12cd34"] = () => pollView({ "1011": 1 }, 1);
    routes["GET /api/likes/agent/1011"] = () => ({ count: 2, liked: true });
    const { store } = setup();
    const target = { type: "agent", id: "1011" } as const;
    const poll = store.dispatch(
      pollsApi.endpoints.getPoll.initiate("ab12cd34"),
    );
    const likes = store.dispatch(likesApi.endpoints.getLikes.initiate(target));
    await Promise.all([poll, likes]);
    await store.dispatch(authApi.endpoints.logout.initiate());
    await vi.waitFor(() =>
      expect(requests.filter((r) => r.startsWith("GET")).length).toBe(4),
    );
    poll.unsubscribe();
    likes.unsubscribe();
  });
});

describe("teams", () => {
  it("sortTeams puts ties newest first", () => {
    const list = [
      { score: 1, createdAt: "2026-12-01T00:00:00.000Z" },
      { score: 1, createdAt: "2026-12-03T00:00:00.000Z" },
      { score: 5, createdAt: "2026-12-02T00:00:00.000Z" },
    ];
    sortTeams(list);
    expect(list.map((t) => t.createdAt.slice(0, 10))).toEqual([
      "2026-12-02",
      "2026-12-03",
      "2026-12-01",
    ]);
  });

  it("team:score re-sorts the team list", async () => {
    routes["GET /api/teams"] = () => [
      teamView("aaaaaaaa", 2),
      teamView("bbbbbbbb", 1),
    ];
    const { socket, store } = setup();
    const sub = store.dispatch(teamsApi.endpoints.listTeams.initiate());
    await sub;
    await vi.waitFor(() => expect(socket.joins("teams")).toBe(1));

    socket.trigger("team:score", { teamId: "bbbbbbbb", score: 3 });
    expect(listedTeams(store)?.map((t) => t.id)).toEqual([
      "bbbbbbbb",
      "aaaaaaaa",
    ]);
    expect(listedTeams(store)?.[0]?.score).toBe(3);
    sub.unsubscribe();
  });

  it("team:created inserts by score with myVote null", async () => {
    routes["GET /api/teams"] = () => [
      teamView("aaaaaaaa", 2),
      teamView("bbbbbbbb", 0),
    ];
    const { socket, store } = setup();
    const sub = store.dispatch(teamsApi.endpoints.listTeams.initiate());
    await sub;
    await vi.waitFor(() => expect(socket.joins("teams")).toBe(1));

    const { myVote: _omit, ...rest } = {
      ...teamView("cccccccc", 1),
      myVote: 1 as const,
    };
    const created: TeamSummary = rest;
    socket.trigger("team:created", created);
    expect(listedTeams(store)?.map((t) => t.id)).toEqual([
      "aaaaaaaa",
      "cccccccc",
      "bbbbbbbb",
    ]);
    expect(listedTeams(store)?.[1]?.myVote).toBeNull();
    sub.unsubscribe();
  });

  it("team:deleted removes the team from the list", async () => {
    routes["GET /api/teams"] = () => [
      teamView("aaaaaaaa", 2),
      teamView("bbbbbbbb", 1),
    ];
    const { socket, store } = setup();
    const sub = store.dispatch(teamsApi.endpoints.listTeams.initiate());
    await sub;
    await vi.waitFor(() => expect(socket.joins("teams")).toBe(1));

    socket.trigger("team:deleted", { id: "aaaaaaaa" });
    expect(listedTeams(store)?.map((t) => t.id)).toEqual(["bbbbbbbb"]);
    sub.unsubscribe();
  });

  it("team:score updates the open team only for its id", async () => {
    routes["GET /api/teams/aaaaaaaa"] = () => teamView("aaaaaaaa", 2);
    const { socket, store } = setup();
    const sub = store.dispatch(teamsApi.endpoints.getTeam.initiate("aaaaaaaa"));
    await sub;
    await vi.waitFor(() => expect(socket.joins("team:aaaaaaaa")).toBe(1));
    const open = () =>
      teamsApi.endpoints.getTeam.select("aaaaaaaa")(store.getState()).data;

    socket.trigger("team:score", { teamId: "bbbbbbbb", score: 9 });
    expect(open()?.score).toBe(2);
    socket.trigger("team:score", { teamId: "aaaaaaaa", score: 4 });
    expect(open()?.score).toBe(4);
    sub.unsubscribe();
  });

  it("voteTeam with null sends DELETE and patches the list row", async () => {
    routes["GET /api/teams"] = () => [
      { ...teamView("aaaaaaaa", 2), myVote: 1 },
      teamView("bbbbbbbb", 1),
    ];
    routes["DELETE /api/teams/aaaaaaaa/vote"] = () => teamView("aaaaaaaa", 1);
    const { store } = setup();
    const sub = store.dispatch(teamsApi.endpoints.listTeams.initiate());
    await sub;

    await store.dispatch(
      teamsApi.endpoints.voteTeam.initiate({ teamId: "aaaaaaaa", value: null }),
    );
    expect(requests).toContain(
      "DELETE http://api.test/api/teams/aaaaaaaa/vote",
    );
    expect(listedTeams(store)?.[0]).toMatchObject({
      id: "aaaaaaaa",
      score: 1,
      myVote: null,
    });
    sub.unsubscribe();
  });

  it("logout refetches open teams", async () => {
    routes["POST /api/auth/logout"] = () => null;
    routes["GET /api/teams"] = () => [teamView("aaaaaaaa", 2)];
    routes["GET /api/teams/aaaaaaaa"] = () => teamView("aaaaaaaa", 2);
    const { store } = setup();
    const list = store.dispatch(teamsApi.endpoints.listTeams.initiate());
    const open = store.dispatch(
      teamsApi.endpoints.getTeam.initiate("aaaaaaaa"),
    );
    await Promise.all([list, open]);
    await store.dispatch(authApi.endpoints.logout.initiate());
    await vi.waitFor(() =>
      expect(requests.filter((r) => r.startsWith("GET")).length).toBe(4),
    );
    list.unsubscribe();
    open.unsubscribe();
  });

  it("vote sends { option }", async () => {
    let sent: unknown;
    routes["POST /api/polls/ab12cd34/votes"] = ({ body }) => {
      sent = JSON.parse(body);
      return pollView({ "1011": 0, "1021": 1 }, 1);
    };
    const { store } = setup();
    await store.dispatch(
      pollsApi.endpoints.vote.initiate({ pollId: "ab12cd34", option: "1021" }),
    );
    expect(sent).toEqual({ option: "1021" });
  });
});
