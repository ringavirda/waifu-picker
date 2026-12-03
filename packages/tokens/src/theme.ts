import { elements, ranks } from "./tokens.js";

/**
 * Builds the Tailwind v4 `@theme` block: `--color-element-<slug>` for every element
 * and `--color-rank-<s|a>` for every rank.
 * @returns the CSS text, ending with a newline
 */
export const themeCss = (): string => {
  const lines = [
    ...Object.entries(elements).map(([slug, { color }]) => `  --color-element-${slug}: ${color};`),
    ...Object.entries(ranks).map(([slug, { color }]) => `  --color-rank-${slug}: ${color};`),
  ];
  return `@theme {\n${lines.join("\n")}\n}\n`;
};
