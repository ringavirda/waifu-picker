import { describe, expect, it } from "vitest";
import {
  FAVORITES_KEY,
  readFavorites,
  toggleFavorite,
  type KeyValueStorage,
} from "../../src/favorites/favorites.js";

const memory = (
  initial?: string,
): KeyValueStorage & { value: string | null } => ({
  value: initial ?? null,
  getItem() {
    return this.value;
  },
  setItem(_key, value) {
    this.value = value;
  },
});

describe("favorites", () => {
  it("readFavorites survives a broken value", () => {
    expect(readFavorites(memory("{not json")).size).toBe(0);
    expect(readFavorites(memory('{"a":1}')).size).toBe(0);
    expect([...readFavorites(memory('["1011",5,"1021"]'))]).toEqual([
      "1011",
      "1021",
    ]);
  });

  it("toggleFavorite adds then removes", () => {
    const storage = memory();
    expect([...toggleFavorite(storage, "1011")]).toEqual(["1011"]);
    expect(storage.value).toBe('["1011"]');
    expect(toggleFavorite(storage, "1011").size).toBe(0);
    expect(storage.value).toBe("[]");
    expect(FAVORITES_KEY).toBe("waifu:favorites");
  });
});
