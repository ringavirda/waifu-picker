import { expect, it } from "vitest";
import { themeCss } from "./theme.js";
import { elements } from "./tokens.js";

it("theme.css has a color for every element", () => {
  const css = themeCss();
  for (const [slug, { color }] of Object.entries(elements)) {
    expect(css).toContain(`--color-element-${slug}: ${color};`);
  }
});
