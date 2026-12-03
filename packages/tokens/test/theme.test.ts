import { expect, it } from "vitest";
import { themeCss } from "../src/theme.js";
import { elements, lightPalette, palette } from "../src/tokens.js";

const blocks = () => {
  const [dark, light] = themeCss().split(".light {");
  return { dark, light };
};

it("theme.css has a color for every element", () => {
  const css = themeCss();
  for (const [slug, { color }] of Object.entries(elements)) {
    expect(css).toContain(`--color-element-${slug}: ${color};`);
  }
});

it("theme.css has every palette color", () => {
  const css = themeCss();
  for (const [role, color] of Object.entries(palette)) {
    expect(css).toContain(`--color-${role}: ${color};`);
  }
});

it("the dark colors are the theme and the light ones override them under .light", () => {
  const { dark, light } = blocks();
  expect(dark).toMatch(/^@theme \{/);
  expect(light).toBeDefined();
  for (const [role, color] of Object.entries(lightPalette)) {
    expect(light).toContain(`--color-${role}: ${color};`);
    expect(dark).toContain(
      `--color-${role}: ${palette[role as keyof typeof palette]};`,
    );
  }
  for (const [slug, { color, light: lightColor }] of Object.entries(elements)) {
    expect(light).toContain(`--color-element-${slug}: ${lightColor};`);
    expect(dark).toContain(`--color-element-${slug}: ${color};`);
  }
});

it("the light theme gives every palette role a value", () => {
  expect(Object.keys(lightPalette).sort()).toEqual(Object.keys(palette).sort());
});
