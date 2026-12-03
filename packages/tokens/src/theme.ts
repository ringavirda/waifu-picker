import { elements, lightPalette, palette, ranks } from "./tokens.js";

/** The class on `<html>` that switches the page to the light theme. */
export const LIGHT_CLASS = "light";

/**
 * Builds the Tailwind v4 `@theme` block with the dark colors: `--color-<role>` for every
 * palette color, `--color-element-<slug>` for every element and `--color-rank-<s|a>` for
 * every rank. A `.light` rule after it overrides the palette and element colors.
 * @returns the CSS text, ending with a newline
 */
export const themeCss = (): string => {
  const dark = [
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
  const light = [
    ...Object.entries(lightPalette).map(
      ([role, color]) => `  --color-${role}: ${color};`,
    ),
    ...Object.entries(elements).map(
      ([slug, { light }]) => `  --color-element-${slug}: ${light};`,
    ),
  ];
  return `@theme {\n${dark.join("\n")}\n}\n\n.${LIGHT_CLASS} {\n${light.join("\n")}\n}\n`;
};
