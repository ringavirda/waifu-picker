import { describe, expect, it } from "vitest";
import { elementName, toAgents, type ZzzAvatars } from "./zzz.js";
import { filterAgents, parseAgentFilters } from "./filters.js";

const avatars: ZzzAvatars = {
  "1011": {
    Name: "Avatar_Female_Size02_Anbi",
    Rarity: 3,
    ProfessionType: "Stun",
    ElementTypes: ["Elec"],
    Image: "/ui/zzz/IconRole01.png",
    CircleIcon: "/ui/zzz/IconRoleCircle01.png",
  },
  "1091": {
    Name: "Avatar_Female_Size03_Soukaku",
    Rarity: 4,
    ProfessionType: "Anomaly",
    ElementTypes: ["FireFrost", "Ice"],
    Image: "/ui/zzz/IconRole09.png",
    CircleIcon: "/ui/zzz/IconRoleCircle09.png",
  },
  "9999": {
    Name: "Avatar_Unnamed",
    Rarity: 4,
    ProfessionType: "Attack",
    ElementTypes: ["Fire"],
    Image: "/ui/zzz/IconRole99.png",
    CircleIcon: "/ui/zzz/IconRoleCircle99.png",
  },
};

const names = {
  Avatar_Female_Size02_Anbi: "Anby Demara",
  Avatar_Female_Size03_Soukaku: "Soukaku",
};

const agents = toAgents(avatars, names);

describe("toAgents", () => {
  it("takes the name from locs", () => {
    expect(agents.map((a) => a.name)).toEqual(["Anby Demara", "Soukaku"]);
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
    expect(agents.find((a) => a.id === "1091")).toMatchObject({ element: "Ice", elementSlug: "ice" });
  });
});

describe("elementName", () => {
  it("names Elec and Physics, passes unknown codes", () => {
    expect(elementName("Elec")).toBe("Electric");
    expect(elementName("Physics")).toBe("Physical");
    expect(elementName("Wind")).toBe("Wind");
  });
});

describe("parseAgentFilters", () => {
  it("reads ICE as ice", () => {
    expect(parseAgentFilters(new URLSearchParams("element=ICE"), agents).element).toBe("ice");
  });

  it("ignores an unknown element", () => {
    expect(parseAgentFilters(new URLSearchParams("element=wind"), agents).element).toBeNull();
  });

  it("takes the first rarity", () => {
    expect(parseAgentFilters(new URLSearchParams("rarity=a&rarity=s"), agents).rarity).toBe("a");
  });
});

describe("filterAgents", () => {
  const none = parseAgentFilters(new URLSearchParams(), agents);

  it("matches q case-insensitively inside the name", () => {
    expect(filterAgents(agents, { ...none, q: "BY DEM" }, new Set()).map((a) => a.id)).toEqual(["1011"]);
  });

  it("with favorites keeps only favorite ids", () => {
    expect(filterAgents(agents, { ...none, favorites: true }, new Set(["1091"])).map((a) => a.id)).toEqual([
      "1091",
    ]);
  });
});
