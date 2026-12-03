import { describe, expect, it } from "vitest";
import {
  birthdayOf,
  formatBirthday,
  nextBirthday,
} from "../../src/birthdays/birthdays.js";
import type { Agent } from "../../src/agents/zzz.js";

const agent = (id: string, month?: number, day?: number): Agent => ({
  id,
  slug: id,
  name: id,
  element: "Ice",
  elementSlug: "ice",
  role: "Attack",
  roleSlug: "attack",
  rank: "A",
  imageUrl: "",
  iconUrl: "",
  gender: null,
  weapon: null,
  color: "#000000",
  stats: [],
  keyStats: [],
  ...(month && day ? { birthday: { month, day } } : {}),
});

const pick = (agents: Agent[], today: Date) => {
  const next = nextBirthday(agents, today);
  return next && { id: next.agent.id, days: next.days };
};

describe("birthdayOf", () => {
  it("reads MM-DD from the datamined table, undefined when unknown", () => {
    expect([birthdayOf("1011"), birthdayOf("1551")]).toEqual([
      { month: 2, day: 20 },
      undefined,
    ]);
  });
});

describe("formatBirthday", () => {
  it("names the month in English", () => {
    expect(formatBirthday({ month: 2, day: 20 })).toBe("February 20");
  });
});

describe("nextBirthday", () => {
  it("picks the agent whose birthday is today", () => {
    expect(
      pick([agent("2", 2, 21), agent("1", 2, 20)], new Date(2026, 1, 20)),
    ).toEqual({ id: "1", days: 0 });
  });

  it("counts from the local date at any hour", () => {
    expect(
      pick([agent("2", 2, 21), agent("1", 2, 20)], new Date(2026, 1, 20, 23)),
    ).toEqual({ id: "1", days: 0 });
  });

  it("picks the nearest later birthday this year", () => {
    expect(
      pick(
        [agent("1", 2, 20), agent("2", 6, 19), agent("3", 3, 16)],
        new Date(2026, 2, 1),
      ),
    ).toEqual({ id: "3", days: 15 });
  });

  it("wraps from late December to January", () => {
    expect(
      pick(
        [agent("1", 12, 23), agent("2", 6, 1), agent("3", 1, 4)],
        new Date(2026, 11, 28),
      ),
    ).toEqual({ id: "3", days: 7 });
  });

  it("breaks a tie by the lowest id", () => {
    expect(
      pick(
        [agent("1541", 12, 23), agent("1121", 12, 23), agent("1600", 12, 23)],
        new Date(2026, 11, 4),
      ),
    ).toEqual({ id: "1121", days: 19 });
  });

  it("skips agents without a birthday", () => {
    expect(pick([agent("1"), agent("2", 6, 1)], new Date(2026, 0, 1))).toEqual({
      id: "2",
      days: 151,
    });
  });

  it("returns null when no agent has a birthday", () => {
    expect(nextBirthday([agent("1"), agent("2")], new Date(2026, 0, 1))).toBe(
      null,
    );
  });
});
