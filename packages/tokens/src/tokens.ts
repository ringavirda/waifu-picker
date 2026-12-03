/** Element colors by element slug, the slugs `@waifu-picker/zzz` produces. */
export const elements: Record<string, { name: string; color: string }> = {
  physical: { name: "Physical", color: "#e6b35c" },
  fire: { name: "Fire", color: "#e8553d" },
  ice: { name: "Ice", color: "#5fc8e6" },
  electric: { name: "Electric", color: "#4a8cf0" },
  ether: { name: "Ether", color: "#d6537f" },
  wind: { name: "Wind", color: "#4fd1a5" },
  lumen: { name: "Lumen", color: "#f0dc8a" },
};

/** Rank colors by lowercase rank letter. */
export const ranks: Record<"s" | "a", { name: string; color: string }> = {
  s: { name: "S", color: "#f2b632" },
  a: { name: "A", color: "#a15ad6" },
};

/** App colors by role, a dark theme the agent art sits on. */
export const palette = {
  page: "#0d0f14",
  panel: "#171a21",
  raised: "#222630",
  line: "#2e3340",
  fg: "#eef0f4",
  muted: "#9aa1b0",
  primary: "#d4f03c",
  "on-primary": "#12140c",
  danger: "#ff5d6c",
} as const;

/** Spacing steps in pixels. */
export const space = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 } as const;
