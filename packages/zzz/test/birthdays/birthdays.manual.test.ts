import { describe, expect, it, vi } from "vitest";
import { birthdayOf } from "../../src/birthdays/birthdays.js";

vi.mock("../../data/birthdays.manual.json", () => ({
  default: { "1011": "01-02", "1381": "03-04" },
}));

describe("birthdayOf with hand-kept dates", () => {
  it("takes the hand-kept date over the datamined one", () => {
    expect([birthdayOf("1011"), birthdayOf("1381")]).toEqual([
      { month: 1, day: 2 },
      { month: 3, day: 4 },
    ]);
  });
});
