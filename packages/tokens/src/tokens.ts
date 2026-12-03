/**
 * Element colors by element slug, the slugs `@waifu-picker/zzz` produces: `color` for the
 * dark theme, `light` for the light one.
 */
export const elements: Record<
  string,
  { name: string; color: string; light: string }
> = {
  physical: { name: "Physical", color: "#e6b35c", light: "#875500" },
  fire: { name: "Fire", color: "#ee6c57", light: "#ad321c" },
  ice: { name: "Ice", color: "#5fc8e6", light: "#036b87" },
  electric: { name: "Electric", color: "#5b96f2", light: "#2659c4" },
  ether: { name: "Ether", color: "#e0729a", light: "#a82b58" },
  wind: { name: "Wind", color: "#4fd1a5", light: "#06704f" },
  lumen: { name: "Lumen", color: "#f0dc8a", light: "#6e5a00" },
};

/** Rank colors by lowercase rank letter, the same in both themes. */
export const ranks: Record<"s" | "a", { name: string; color: string }> = {
  s: { name: "S", color: "#f2b632" },
  a: { name: "A", color: "#8f4bc8" },
};

/** App colors by role, the dark theme the app opens in. */
export const palette = {
  page: "#0d0f14",
  panel: "#171a21",
  raised: "#222630",
  line: "#2e3340",
  fg: "#eef0f4",
  muted: "#9aa1b0",
  primary: "#a48ae6",
  "on-primary": "#0d0f14",
  star: "#f2b632",
  danger: "#ff5d6c",
} as const;

/** App colors by role for the light theme, the same roles as `palette`. */
export const lightPalette: Record<keyof typeof palette, string> = {
  page: "#f3f4f7",
  panel: "#ffffff",
  raised: "#e9ebf0",
  line: "#d5d9e2",
  fg: "#15171d",
  muted: "#576071",
  primary: "#7a52cf",
  "on-primary": "#ffffff",
  star: "#8f5c00",
  danger: "#c42536",
};

/** Spacing steps in pixels. */
export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
