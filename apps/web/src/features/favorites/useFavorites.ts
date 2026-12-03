import {
  FAVORITES_KEY,
  readFavorites,
  toggleFavorite,
} from "@waifu-picker/store";
import { useMemo, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};

const snapshot = () => window.localStorage.getItem(FAVORITES_KEY) ?? "[]";

const toggle = (id: string) => {
  toggleFavorite(window.localStorage, id);
  for (const listener of listeners) listener();
};

/**
 * The favorite agent ids kept in localStorage. Re-renders on a change made here
 * or in another tab.
 * @returns the ids and a function that adds or removes one
 */
export function useFavorites() {
  const raw = useSyncExternalStore(subscribe, snapshot);
  const favorites = useMemo(
    () => readFavorites({ getItem: () => raw, setItem: () => undefined }),
    [raw],
  );
  return { favorites, toggle };
}
