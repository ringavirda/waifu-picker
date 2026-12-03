import { LIGHT_CLASS } from "@waifu-picker/tokens";
import { useEffect, useSyncExternalStore } from "react";

/** The localStorage key of the theme; the inline scripts in index.html and privacy.html read it too. */
export const THEME_KEY = "theme";

type Theme = "dark" | "light";

const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
};

const snapshot = (): Theme =>
  window.localStorage.getItem(THEME_KEY) === "light" ? "light" : "dark";

const save = (theme: Theme) => {
  window.localStorage.setItem(THEME_KEY, theme);
  for (const listener of listeners) listener();
};

/**
 * The theme kept in localStorage, dark unless it says light. Keeps the light class on
 * `<html>` in step with it, also after a change in another tab.
 * @returns the theme and a function that switches to the other one
 */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, snapshot);
  useEffect(() => {
    document.documentElement.classList.toggle(LIGHT_CLASS, theme === "light");
  }, [theme]);
  return {
    theme,
    toggle: () => save(theme === "light" ? "dark" : "light"),
  };
}
