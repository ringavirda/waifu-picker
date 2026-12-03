import type { Agent } from "./zzz.js";

/** Anything that reads a query parameter, such as `URLSearchParams`. */
export interface ParamReader {
  get(name: string): string | null;
}

/** The agent list filters kept in the address bar. */
export interface AgentFilters {
  /** Name search, trimmed; empty for no search. */
  q: string;
  /** Element slug, or null for any. */
  element: string | null;
  /** Role slug, or null for any. */
  role: string | null;
  /** Rank letter in lowercase, or null for any. */
  rarity: "s" | "a" | null;
  favorites: boolean;
}

/**
 * Reads the filters from query parameters `q`, `element`, `role`, `rarity` and `fav`.
 * Values are read case-insensitively; an element or role no agent has, or a rarity
 * other than `s` and `a`, reads as no filter.
 * @param params the query string
 * @param agents the agents whose elements and roles are valid values
 * @returns the filters, never throws
 */
export const parseAgentFilters = (
  params: ParamReader,
  agents: readonly Agent[],
): AgentFilters => {
  const known = (name: string, valid: Set<string>): string | null => {
    const value = params.get(name)?.toLowerCase() ?? "";
    return valid.has(value) ? value : null;
  };
  const rarity = known("rarity", new Set(["s", "a"]));
  return {
    q: (params.get("q") ?? "").trim(),
    element: known("element", new Set(agents.map((a) => a.elementSlug))),
    role: known("role", new Set(agents.map((a) => a.roleSlug))),
    rarity: rarity as AgentFilters["rarity"],
    favorites: params.get("fav") === "1",
  };
};

/**
 * Applies the filters.
 * @param agents the agents to filter
 * @param f the filters
 * @param favorites ids of the favorite agents, used when `f.favorites` is set
 * @returns the matching agents in their original order
 */
export const filterAgents = (
  agents: readonly Agent[],
  f: AgentFilters,
  favorites: ReadonlySet<string>,
): Agent[] => {
  const q = f.q.toLowerCase();
  return agents.filter(
    (a) =>
      (!q || a.name.toLowerCase().includes(q)) &&
      (!f.element || a.elementSlug === f.element) &&
      (!f.role || a.roleSlug === f.role) &&
      (!f.rarity || a.rank.toLowerCase() === f.rarity) &&
      (!f.favorites || favorites.has(a.id)),
  );
};
