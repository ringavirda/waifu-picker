/** One entry of Enka.Network's `avatars.json`, reduced to the fields the app reads. */
export interface ZzzAvatar {
  /** Key into the English locs table. */
  Name: string;
  /** 4 is an S-rank agent, 3 an A-rank one. */
  Rarity: number;
  ProfessionType: string;
  /** Element codes; a variant such as `FireFrost` comes with its base element. */
  ElementTypes: string[];
  /** Path of the full art, e.g. `/ui/zzz/IconRole01.png`. */
  Image: string;
  /** Path of the round icon. */
  CircleIcon: string;
}

/** `avatars.json`: agent id to entry. */
export type ZzzAvatars = Record<string, ZzzAvatar>;

/** `locs.json`: language code to key to text. */
export type ZzzLocs = Record<string, Record<string, string>>;

/** An agent as the app shows it. */
export interface Agent {
  /** Numeric id as a string, e.g. `1011`. */
  id: string;
  name: string;
  element: string;
  elementSlug: string;
  role: string;
  roleSlug: string;
  rank: "S" | "A";
  /** Full art, served by the proxy under `/zzz/ui/`. */
  imageUrl: string;
  iconUrl: string;
}

/** Path prefix of Enka's store files on the proxy. */
export const ZZZ_STORE = "/zzz/store";

const BASE_ELEMENTS = ["Physics", "Fire", "Ice", "Elec", "Ether"];

const ELEMENT_NAMES: Record<string, string> = {
  Physics: "Physical",
  Elec: "Electric",
};

/**
 * Lowercases text and turns every run of other characters into one `-`.
 * @param text any display text
 * @returns the slug, empty when the text has no letters or digits
 */
export const slug = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/**
 * Display name of an element code.
 * @param code element code from `ElementTypes`
 * @returns `Physical` for `Physics`, `Electric` for `Elec`, any other code unchanged
 */
export const elementName = (code: string): string => ELEMENT_NAMES[code] ?? code;

const fileName = (path: string): string => path.slice(path.lastIndexOf("/") + 1);

/**
 * Joins Enka's agents with their English names.
 * @param avatars parsed `avatars.json`
 * @param names English texts, `locs.en`
 * @returns agents sorted by name; agents without an English name are dropped
 */
export const toAgents = (avatars: ZzzAvatars, names: Record<string, string>): Agent[] => {
  const agents: Agent[] = [];
  for (const [id, avatar] of Object.entries(avatars)) {
    const name = names[avatar.Name];
    if (!name) continue;
    const code = avatar.ElementTypes.find((c) => BASE_ELEMENTS.includes(c)) ?? avatar.ElementTypes[0] ?? "";
    const element = elementName(code);
    agents.push({
      id,
      name,
      element,
      elementSlug: slug(element),
      role: avatar.ProfessionType,
      roleSlug: slug(avatar.ProfessionType),
      rank: avatar.Rarity === 4 ? "S" : "A",
      imageUrl: `/zzz/ui/${fileName(avatar.Image)}`,
      iconUrl: `/zzz/ui/${fileName(avatar.CircleIcon)}`,
    });
  }
  return agents.sort((a, b) => a.name.localeCompare(b.name));
};
