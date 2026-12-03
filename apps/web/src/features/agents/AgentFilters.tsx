import type { Agent, AgentFilters as Filters } from "@waifu-picker/zzz";
import { useSearchParams } from "react-router";

import { SearchIcon } from "../../ui/icons";

interface Option {
  slug: string;
  name: string;
}

const options = (
  agents: readonly Agent[],
  slugOf: (a: Agent) => string,
  nameOf: (a: Agent) => string,
): Option[] => {
  const found = new Map<string, string>();
  for (const agent of agents) found.set(slugOf(agent), nameOf(agent));
  return [...found].map(([slug, name]) => ({ slug, name }));
};

interface Props {
  agents: readonly Agent[];
  filters: Filters;
}

export function AgentFilters({ agents, filters }: Props) {
  const [params, setParams] = useSearchParams();

  const change = (name: string, value: string, replace: boolean) => {
    const next = new URLSearchParams(params);
    if (value) next.set(name, value);
    else next.delete(name);
    setParams(next, { replace });
  };

  const select = (
    name: string,
    label: string,
    value: string | null,
    choices: Option[],
  ) => (
    <select
      aria-label={label}
      value={value ?? ""}
      onChange={(event) => change(name, event.target.value, false)}
      className="field w-auto flex-1 cursor-pointer sm:flex-none"
    >
      <option value="">{label}</option>
      {choices.map((choice) => (
        <option key={choice.slug} value={choice.slug}>
          {choice.name}
        </option>
      ))}
    </select>
  );

  return (
    <div className="panel flex flex-wrap items-center gap-2 p-3">
      <label className="relative w-full sm:w-auto sm:flex-1">
        <SearchIcon className="text-muted pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
        <input
          type="search"
          aria-label="Search"
          placeholder="Search by name"
          value={filters.q}
          onChange={(event) => change("q", event.target.value, true)}
          className="field pl-9"
        />
      </label>
      {select(
        "element",
        "Element",
        filters.element,
        options(
          agents,
          (a) => a.elementSlug,
          (a) => a.element,
        ),
      )}
      {select(
        "role",
        "Role",
        filters.role,
        options(
          agents,
          (a) => a.roleSlug,
          (a) => a.role,
        ),
      )}
      <label
        className={`btn has-focus-visible:outline-primary flex-1 has-focus-visible:outline-2 sm:flex-none ${filters.favorites ? "border-rank-s text-rank-s" : ""}`}
      >
        <input
          type="checkbox"
          checked={filters.favorites}
          onChange={(event) =>
            change("fav", event.target.checked ? "1" : "", false)
          }
          className="accent-rank-s h-4 w-4"
        />
        Favorites
      </label>
      {select("rarity", "Rank", filters.rarity, [
        { slug: "s", name: "S" },
        { slug: "a", name: "A" },
      ])}
    </div>
  );
}
