import { MoonIcon, SunIcon } from "../../ui/icons";
import { useTheme } from "./useTheme";

export function ThemeToggle() {
  const { theme, toggle } = useTheme();
  const label = `Switch to ${theme === "light" ? "dark" : "light"} theme`;
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={toggle}
      className="text-muted hover:text-fg hover:bg-raised flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg transition"
    >
      {theme === "light" ? <MoonIcon /> : <SunIcon />}
    </button>
  );
}
