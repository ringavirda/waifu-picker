export const BASE_ELEMENTS = ["Physics", "Fire", "Ice", "Elec", "Ether"];

const ELEMENT_NAMES: Record<string, string> = {
  Physics: "Physical",
  Elec: "Electric",
};

/**
 * Display name of an element code.
 * @param code element code from `ElementTypes`
 * @returns `Physical` for `Physics`, `Electric` for `Elec`, any other code unchanged
 */
export const elementName = (code: string): string =>
  ELEMENT_NAMES[code] ?? code;

type Format = "number" | "percent" | "rate";

/** Property id, locs key of its name and how its raw value reads, from Enka's `property.json`. */
export const STATS: [number, string, Format][] = [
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
export const formatStat = (raw: number, format: Format): string =>
  format === "number"
    ? String(raw)
    : `${raw / 100}${format === "percent" ? "%" : ""}`;
