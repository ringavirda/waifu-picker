import { elements, palette, ranks } from "./tokens.js";

/**
 * Builds the Tailwind v4 `@theme` block: `--color-<role>` for every palette color,
 * `--color-element-<slug>` for every element and `--color-rank-<s|a>` for every rank.
 * @returns the CSS text, ending with a newline
 */
export const themeCss = (): string => {
  const lines = [
    ...Object.entries(palette).map(
      ([role, color]) => `  --color-${role}: ${color};`,
    ),
    ...Object.entries(elements).map(
      ([slug, { color }]) => `  --color-element-${slug}: ${color};`,
    ),
    ...Object.entries(ranks).map(
      ([slug, { color }]) => `  --color-rank-${slug}: ${color};`,
    ),
  ];
  return `@theme {\n${lines.join("\n")}\n}\n`;
};
