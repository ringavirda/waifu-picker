import type { Agent, AgentFilters as Filters } from "@waifu-picker/zzz";
import { useSearchParams } from "react-router";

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
      className="rounded border border-gray-300 bg-white px-2 py-1"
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
    <div className="flex flex-wrap gap-2">
      <input
        type="search"
        aria-label="Search"
        placeholder="Search"
        value={filters.q}
        onChange={(event) => change("q", event.target.value, true)}
        className="w-full rounded border border-gray-300 bg-white px-2 py-1 sm:w-auto sm:flex-1"
      />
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
      <label className="flex items-center gap-1 px-1">
        <input
          type="checkbox"
          checked={filters.favorites}
          onChange={(event) =>
            change("fav", event.target.checked ? "1" : "", false)
          }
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
