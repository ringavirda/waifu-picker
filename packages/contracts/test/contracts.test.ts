import { describe, expect, it } from "vitest";
import {
  COMMENT_MAX,
  CommentBody,
  CreatePollBody,
  ROOM_PATTERN,
  Target,
  rooms,
} from "../src/index.js";

describe("contracts", () => {
  it("CreatePollBody rejects one option", () => {
    const result = CreatePollBody.safeParse({
      title: "Best",
      options: ["1011"],
    });
    expect(result.success).toBe(false);
  });

  it("CreatePollBody rejects a repeated agent", () => {
    const result = CreatePollBody.safeParse({
      title: "Best",
      options: ["1011", "1011"],
    });
    expect(result.success).toBe(false);
  });

  it("CreatePollBody trims the title", () => {
    const result = CreatePollBody.parse({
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
});
