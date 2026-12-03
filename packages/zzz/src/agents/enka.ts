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
