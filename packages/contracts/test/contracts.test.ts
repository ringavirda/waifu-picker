import { describe, expect, it } from "vitest";
import {
  COMMENT_MAX,
  CommentBody,
  CreatePollBody,
  CreateTeamBody,
  ROOM_PATTERN,
  Target,
  TeamVoteBody,
  VoteBody,
  rooms,
} from "../src/index.js";

describe("contracts", () => {
  it("CreatePollBody rejects one option", () => {
    const result = CreatePollBody.safeParse({
      kind: "agent",
      title: "Best",
      options: ["1011"],
    });
    expect(result.success).toBe(false);
  });

  it("CreatePollBody rejects a repeated agent", () => {
    const result = CreatePollBody.safeParse({
      kind: "agent",
      title: "Best",
      options: ["1011", "1011"],
    });
    expect(result.success).toBe(false);
  });

  it("CreatePollBody trims the title", () => {
    const result = CreatePollBody.parse({
      kind: "agent",
      title: "  Best  ",
      options: ["1011", "1021"],
    });
    expect(result.title).toBe("Best");
  });

  it("Target rejects a poll id on an agent target", () => {
    expect(Target.safeParse({ type: "agent", id: "ab12cd34" }).success).toBe(
      false,
    );
    expect(Target.safeParse({ type: "agent", id: "1011" }).success).toBe(true);
    expect(Target.safeParse({ type: "poll", id: "ab12cd34" }).success).toBe(
      true,
    );
  });

  it("CommentBody rejects 1001 characters", () => {
    expect(
      CommentBody.safeParse({ text: "a".repeat(COMMENT_MAX) }).success,
    ).toBe(true);
    expect(
      CommentBody.safeParse({ text: "a".repeat(COMMENT_MAX + 1) }).success,
    ).toBe(false);
  });

  it("ROOM_PATTERN rejects poll:../x", () => {
    expect(ROOM_PATTERN.test("poll:../x")).toBe(false);
    expect(ROOM_PATTERN.test("xpoll:ab12cd34")).toBe(false);
    expect(ROOM_PATTERN.test("poll:ab12cd34")).toBe(true);
  });

  it("rooms.target names agent:1011", () => {
    expect(rooms.target({ type: "agent", id: "1011" })).toBe("agent:1011");
  });

  it("Target accepts a team id on a team target", () => {
    expect(Target.safeParse({ type: "team", id: "ab12cd34" }).success).toBe(
      true,
    );
  });

  it("Target rejects an agent id on a team target", () => {
    expect(Target.safeParse({ type: "team", id: "1011" }).success).toBe(false);
  });

  it("CreateTeamBody rejects two members", () => {
    expect(
      CreateTeamBody.safeParse({ name: "A", members: ["1011", "1021"] })
        .success,
    ).toBe(false);
  });

  it("CreateTeamBody rejects four", () => {
    expect(
      CreateTeamBody.safeParse({
        name: "A",
        members: ["1011", "1021", "1031", "1041"],
      }).success,
    ).toBe(false);
    expect(
      CreateTeamBody.safeParse({
        name: "A",
        members: ["1011", "1021", "1031"],
      }).success,
    ).toBe(true);
  });

  it("CreateTeamBody rejects a repeated agent", () => {
    expect(
      CreateTeamBody.safeParse({
        name: "A",
        members: ["1011", "1011", "1031"],
      }).success,
    ).toBe(false);
  });

  it("CreateTeamBody trims the name and rejects 41 characters", () => {
    const members = ["1011", "1021", "1031"];
    expect(CreateTeamBody.parse({ name: "  Best  ", members }).name).toBe(
      "Best",
    );
    expect(
      CreateTeamBody.safeParse({ name: "a".repeat(40), members }).success,
    ).toBe(true);
    expect(
      CreateTeamBody.safeParse({ name: "a".repeat(41), members }).success,
    ).toBe(false);
  });

  it("TeamVoteBody rejects 0 and 2", () => {
    expect(TeamVoteBody.safeParse({ value: 1 }).success).toBe(true);
    expect(TeamVoteBody.safeParse({ value: -1 }).success).toBe(true);
    expect(TeamVoteBody.safeParse({ value: 0 }).success).toBe(false);
    expect(TeamVoteBody.safeParse({ value: 2 }).success).toBe(false);
  });

  it("CreatePollBody rejects a missing kind", () => {
    expect(
      CreatePollBody.safeParse({ title: "Best", options: ["1011", "1021"] })
        .success,
    ).toBe(false);
  });

  it("CreatePollBody rejects agent ids in a team poll", () => {
    expect(
      CreatePollBody.safeParse({
        kind: "team",
        title: "Best",
        options: ["1011", "1021"],
      }).success,
    ).toBe(false);
    expect(
      CreatePollBody.safeParse({
        kind: "team",
        title: "Best",
        options: ["ab12cd34", "ef56gh78"],
      }).success,
    ).toBe(true);
  });

  it("CreatePollBody rejects a repeated team", () => {
    expect(
      CreatePollBody.safeParse({
        kind: "team",
        title: "Best",
        options: ["ab12cd34", "ab12cd34"],
      }).success,
    ).toBe(false);
  });

  it("VoteBody rejects { agentId }", () => {
    expect(VoteBody.safeParse({ agentId: "1011" }).success).toBe(false);
    expect(VoteBody.safeParse({ option: "1011" }).success).toBe(true);
  });

  it("ROOM_PATTERN admits teams and team:abcd1234, rejects team:../x and team:ABCD1234", () => {
    expect(ROOM_PATTERN.test("teams")).toBe(true);
    expect(ROOM_PATTERN.test("team:abcd1234")).toBe(true);
    expect(ROOM_PATTERN.test("team:../x")).toBe(false);
    expect(ROOM_PATTERN.test("team:ABCD1234")).toBe(false);
    expect(ROOM_PATTERN.test("xteam:abcd1234")).toBe(false);
  });

  it("rooms.target names team:abcd1234", () => {
    expect(rooms.target({ type: "team", id: "abcd1234" })).toBe(
      "team:abcd1234",
    );
  });
});
