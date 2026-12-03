import { describe, expect, it } from "vitest";
import {
  elementName,
  slug,
  toAgents,
  type ZzzAvatars,
} from "../../src/agents/zzz.js";
import { filterAgents, parseAgentFilters } from "../../src/agents/filters.js";

const avatars: ZzzAvatars = {
  "1011": {
    Name: "Avatar_Female_Size02_Anbi",
    Rarity: 3,
    ProfessionType: "Stun",
    ElementTypes: ["Elec"],
    Image: "/ui/zzz/IconRole01.png",
    CircleIcon: "/ui/zzz/IconRoleCircle01.png",
    Colors: { Accent: "#aece32", AccentExtra: "#dcfa22" },
    BaseProps: {
      "11101": 603,
      "13101": 0,
      "12201": 118,
      "20101": 500,
      "30501": 120,
      "32001": 0,
    },
    HighlightProps: [12201],
  },
  "1081": {
    Name: "Avatar_Male_Size03_Billy",
    Rarity: 3,
    ProfessionType: "Attack",
    ElementTypes: ["Physics"],
    Image: "/ui/zzz/IconRole08.png",
    CircleIcon: "/ui/zzz/IconRoleCircle08.png",
    Colors: { Accent: "#c94b3d", AccentExtra: "#ff263b" },
    BaseProps: {},
    HighlightProps: [12101, 23101, 99999],
  },
  "1091": {
    Name: "Avatar_Female_Size03_Soukaku",
    Rarity: 4,
    ProfessionType: "Anomaly",
    ElementTypes: ["FireFrost", "Ice"],
    Image: "/ui/zzz/IconRole09.png",
    CircleIcon: "/ui/zzz/IconRoleCircle09.png",
    Colors: { Accent: "#22bdcc", AccentExtra: "#00e4ff" },
    BaseProps: {},
    HighlightProps: [],
  },
  "2011": {
    Name: "Avatar_Eous",
    Rarity: 3,
    ProfessionType: "Support",
    ElementTypes: ["Physics"],
    Image: "/ui/zzz/IconRole20.png",
    CircleIcon: "/ui/zzz/IconRoleCircle20.png",
    Colors: { Accent: "#000000", AccentExtra: "#000000" },
    BaseProps: {},
    HighlightProps: [],
  },
  "9999": {
    Name: "Avatar_Unnamed",
    Rarity: 4,
    ProfessionType: "Attack",
    ElementTypes: ["Fire"],
    Image: "/ui/zzz/IconRole99.png",
    CircleIcon: "/ui/zzz/IconRoleCircle99.png",
    Colors: { Accent: "#000000", AccentExtra: "#000000" },
    BaseProps: {},
    HighlightProps: [],
  },
};

const names = {
  Avatar_Female_Size02_Anbi: "Anby Demara",
  Avatar_Male_Size03_Billy: "Billy",
  Avatar_Female_Size03_Soukaku: "Soukaku",
  Avatar_Eous: "Eous",
  Item_Weapon_A_1011_Name: "Demara Battery Mark II",
  HpMax: "HP",
  Atk: "ATK",
  Def: "DEF",
  BreakStun: "Impact",
  Crit: "CRIT Rate",
  PenRatio: "PEN Ratio",
  SpRecover: "Energy Regen",
};

const byId = (id: string) => agents.find((a) => a.id === id);

const agents = toAgents(avatars, names);

describe("toAgents", () => {
  it("takes the name from locs", () => {
    expect(agents.map((a) => a.name)).toEqual([
      "Anby Demara",
      "Billy",
      "Eous",
      "Soukaku",
    ]);
  });

  it("drops agents without an English name", () => {
    expect(agents.map((a) => a.id)).not.toContain("9999");
  });

  it("maps Rarity 4 to S and 3 to A", () => {
    expect(agents.find((a) => a.id === "1091")?.rank).toBe("S");
    expect(agents.find((a) => a.id === "1011")?.rank).toBe("A");
  });

  it("builds /zzz/ui urls from the file name", () => {
    expect(agents.find((a) => a.id === "1011")).toMatchObject({
      imageUrl: "/zzz/ui/IconRole01.png",
      iconUrl: "/zzz/ui/IconRoleCircle01.png",
    });
  });

  it("prefers the base element over a variant", () => {
    expect(agents.find((a) => a.id === "1091")).toMatchObject({
      element: "Ice",
      elementSlug: "ice",
    });
  });

  it("reads the gender from the name key, null when it names neither", () => {
    expect([
      byId("1011")?.gender,
      byId("1081")?.gender,
      byId("2011")?.gender,
    ]).toEqual(["Female", "Male", null]);
  });

  it("names the signature W-Engine by rank and id, null when locs has none", () => {
    expect([byId("1011")?.weapon, byId("1081")?.weapon]).toEqual([
      "Demara Battery Mark II",
      null,
    ]);
  });

  it("slugs the name", () => {
    expect(byId("1011")?.slug).toBe("anby-demara");
  });

  it("gives every agent its own slug", () => {
    const slugs = agents.map((a) => a.slug);
    expect(new Set(slugs).size).toBe(agents.length);
  });

  it("takes AccentExtra as the color", () => {
    expect(byId("1011")?.color).toBe("#dcfa22");
  });

  it("formats the non-zero level 1 stats, HP first", () => {
    expect(byId("1011")?.stats).toEqual([
      { name: "HP", value: "603" },
      { name: "Impact", value: "118" },
      { name: "CRIT Rate", value: "5%" },
      { name: "Energy Regen", value: "1.2" },
    ]);
  });

  it("takes the birthday by id, none when unknown", () => {
    expect([byId("1011")?.birthday, byId("2011")?.birthday]).toEqual([
      { month: 2, day: 20 },
      undefined,
    ]);
  });

  it("names the highlighted stats, skipping unknown ids", () => {
    expect(byId("1081")?.keyStats).toEqual(["ATK", "PEN Ratio"]);
  });
});

describe("elementName", () => {
  it("names Elec and Physics, passes unknown codes", () => {
    expect(elementName("Elec")).toBe("Electric");
    expect(elementName("Physics")).toBe("Physical");
    expect(elementName("Wind")).toBe("Wind");
  });
});

describe("slug", () => {
  it("joins the words of a name with one dash", () => {
    expect(slug("Orphie & Magus")).toBe("orphie-magus");
  });
});

describe("parseAgentFilters", () => {
  it("reads ICE as ice", () => {
    expect(
      parseAgentFilters(new URLSearchParams("element=ICE"), agents).element,
    ).toBe("ice");
  });

  it("ignores an unknown element", () => {
    expect(
      parseAgentFilters(new URLSearchParams("element=wind"), agents).element,
    ).toBeNull();
  });

  it("takes the first rarity", () => {
    expect(
      parseAgentFilters(new URLSearchParams("rarity=a&rarity=s"), agents)
        .rarity,
    ).toBe("a");
  });
});

describe("filterAgents", () => {
  const none = parseAgentFilters(new URLSearchParams(), agents);

  it("matches q case-insensitively inside the name", () => {
    expect(
      filterAgents(agents, { ...none, q: "BY DEM" }, new Set()).map(
        (a) => a.id,
      ),
    ).toEqual(["1011"]);
  });

  it("with favorites keeps only favorite ids", () => {
    expect(
      filterAgents(agents, { ...none, favorites: true }, new Set(["1091"])).map(
        (a) => a.id,
      ),
    ).toEqual(["1091"]);
  });
});
