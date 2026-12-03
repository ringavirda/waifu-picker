/** The part of the browser key-value storage the favorites use. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Storage key of the favorites list. */
export const FAVORITES_KEY = "waifu:favorites";

/**
 * Reads the favorite agent ids.
 * @param storage where the list is kept
 * @returns the ids; empty when nothing is stored or the stored value is not a JSON array of strings
 */
export const readFavorites = (storage: KeyValueStorage): Set<string> => {
  try {
    const value: unknown = JSON.parse(storage.getItem(FAVORITES_KEY) ?? "[]");
    if (!Array.isArray(value)) return new Set();
    return new Set(value.filter((id): id is string => typeof id === "string"));
  } catch {
    return new Set();
  }
};

/**
 * Adds an id to the favorites, or removes it when it is already there, and saves the list.
 * @param storage where the list is kept
 * @param id agent id
 * @returns the favorites after the change
 */
export const toggleFavorite = (
  storage: KeyValueStorage,
  id: string,
): Set<string> => {
  const favorites = readFavorites(storage);
  if (!favorites.delete(id)) favorites.add(id);
  storage.setItem(FAVORITES_KEY, JSON.stringify([...favorites]));
  return favorites;
};
