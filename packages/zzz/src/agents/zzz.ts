import { birthdayOf, type Birthday } from "../birthdays/birthdays.js";
import type { ZzzAvatars } from "./enka.js";
import { BASE_ELEMENTS, elementName, formatStat, STATS } from "./stats.js";

export type { ZzzAvatar, ZzzAvatars, ZzzLocs } from "./enka.js";
export { elementName } from "./stats.js";

/** One stat of an agent. */
export interface AgentStat {
  /** English name from locs, e.g. `CRIT Rate`. */
  name: string;
  /** Display value, e.g. `95`, `5%` or `1.2`. */
  value: string;
}

/** An agent as the app shows it. */
export interface Agent {
  /** Numeric id as a string, e.g. `1011`. */
  id: string;
  /** The name as a URL segment, e.g. `orphie-magus` for `Orphie & Magus`. */
  slug: string;
  name: string;
  element: string;
  elementSlug: string;
  role: string;
  roleSlug: string;
  rank: "S" | "A";
  /** Full art, served by the proxy under `/zzz/ui/`. */
  imageUrl: string;
  iconUrl: string;
  /** Read from the `Avatar_Female_...` name key; null when the key names neither. */
  gender: "Female" | "Male" | null;
  /** Name of the agent's signature W-Engine, or null when locs has none. */
  weapon: string | null;
  /** Accent color as `#rrggbb`. */
  color: string;
  /** Level 1 stats that are not zero, HP, ATK, DEF and Impact first. */
  stats: AgentStat[];
  /** Names of the stats the game highlights for the agent. */
  keyStats: string[];
  /** Absent for agents neither birthday table knows. */
  birthday?: Birthday;
}

/** Path prefix of Enka's store files on the proxy. */
export const ZZZ_STORE = "/zzz/store";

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

const fileName = (path: string): string =>
  path.slice(path.lastIndexOf("/") + 1);

const genderOf = (key: string): Agent["gender"] => {
  const word = key.split("_")[1];
  return word === "Female" || word === "Male" ? word : null;
};

/**
 * Joins Enka's agents with their English names.
 * @param avatars parsed `avatars.json`
 * @param names English texts, `locs.en`; also the source of stat and W-Engine names
 * @returns agents sorted by name; agents without an English name are dropped
 */
export const toAgents = (
  avatars: ZzzAvatars,
  names: Record<string, string>,
): Agent[] => {
  const agents: Agent[] = [];
  const statName = (id: number): string | undefined => {
    const key = STATS.find(([statId]) => statId === id)?.[1];
    return key && names[key];
  };
  for (const [id, avatar] of Object.entries(avatars)) {
    const name = names[avatar.Name];
    if (!name) continue;
    const code =
      avatar.ElementTypes.find((c) => BASE_ELEMENTS.includes(c)) ??
      avatar.ElementTypes[0] ??
      "";
    const element = elementName(code);
    const rank = avatar.Rarity === 4 ? "S" : "A";
    agents.push({
      id,
      slug: slug(name),
      name,
      element,
      elementSlug: slug(element),
      role: avatar.ProfessionType,
      roleSlug: slug(avatar.ProfessionType),
      rank,
      imageUrl: `/zzz/ui/${fileName(avatar.Image)}`,
      iconUrl: `/zzz/ui/${fileName(avatar.CircleIcon)}`,
      gender: genderOf(avatar.Name),
      weapon: names[`Item_Weapon_${rank}_${id}_Name`] ?? null,
      color: avatar.Colors.AccentExtra,
      stats: STATS.flatMap(([statId, key, format]) => {
        const raw = avatar.BaseProps[statId];
        const label = names[key];
        return raw && label
          ? [{ name: label, value: formatStat(raw, format) }]
          : [];
      }),
      keyStats: avatar.HighlightProps.map(statName).filter(
        (label) => label !== undefined,
      ),
      birthday: birthdayOf(id),
    });
  }
  return agents.sort((a, b) => a.name.localeCompare(b.name));
};
