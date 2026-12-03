import { birthdayOf, type Birthday } from "../birthdays/birthdays.js";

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
  /** Colors as `#rrggbb`. */
  Colors: { Accent: string; AccentExtra: string };
  /** Level 1 stats: property id to raw value. */
  BaseProps: Record<string, number>;
  /** Property ids of the stats the game highlights for the agent. */
  HighlightProps: number[];
}

/** `avatars.json`: agent id to entry. */
export type ZzzAvatars = Record<string, ZzzAvatar>;

/** `locs.json`: language code to key to text. */
export type ZzzLocs = Record<string, Record<string, string>>;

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
export const elementName = (code: string): string =>
  ELEMENT_NAMES[code] ?? code;

const fileName = (path: string): string =>
  path.slice(path.lastIndexOf("/") + 1);

type Format = "number" | "percent" | "rate";

/** Property id, locs key of its name and how its raw value reads, from Enka's `property.json`. */
const STATS: [number, string, Format][] = [
  [11101, "HpMax", "number"],
  [12101, "Atk", "number"],
  [13101, "Def", "number"],
  [12201, "BreakStun", "number"],
  [20101, "Crit", "percent"],
  [21101, "CritDmg", "percent"],
  [23101, "PenRatio", "percent"],
  [12301, "SkipDefAtk", "number"],
  [31401, "ElementAbnormalPower", "number"],
  [31201, "ElementMystery", "number"],
  [30501, "SpRecover", "rate"],
  [21301, "SharpCriticalDamage", "percent"],
];

/** Percent and rate values are stored times 100: 500 is 5%, 120 is 1.2 per second. */
const formatStat = (raw: number, format: Format): string =>
  format === "number"
    ? String(raw)
    : `${raw / 100}${format === "percent" ? "%" : ""}`;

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
