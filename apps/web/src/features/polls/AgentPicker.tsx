import type { Agent } from "@waifu-picker/zzz";
import { useRef, useState } from "react";

interface Props {
  agents: Agent[] | undefined;
  picked: string[];
  onToggle: (id: string) => void;
  min: number;
  max: number;
}

export function AgentPicker({ agents, picked, onToggle, min, max }: Props) {
  const [search, setSearch] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  const pick = (id: string) => {
    onToggle(id);
    setSearch("");
    searchRef.current?.focus();
  };

  const needle = search.trim().toLowerCase();
  const matches = (agents ?? []).filter(
    (a) => !picked.includes(a.id) && a.name.toLowerCase().includes(needle),
  );
  const nameOf = (id: string) => agents?.find((a) => a.id === id)?.name ?? id;
  const byId = new Map(agents?.map((a) => [a.id, a]));
  const full = picked.length >= max;

  return (
    <div className="panel space-y-4 p-5 sm:p-6">
      <p className="flex justify-between text-sm font-medium">
        Agents
        <span className="text-muted">
          {min === max
            ? `${picked.length} of ${max} picked`
            : `${picked.length} picked, ${min} to ${max}`}
        </span>
      </p>
      <ul className="flex min-h-10 flex-wrap gap-2">
        {picked.map((id) => (
          <li key={id}>
            <button
              type="button"
              onClick={() => onToggle(id)}
              aria-label={`Remove ${nameOf(id)}`}
              className="bg-primary text-on-primary flex cursor-pointer items-center gap-2 rounded-full py-1 pr-3 pl-1 text-sm font-semibold hover:opacity-85"
            >
              <img
                src={byId.get(id)?.iconUrl}
                alt=""
                className="bg-page h-7 w-7 rounded-full"
              />
              {nameOf(id)}
              <span aria-hidden="true">x</span>
            </button>
          </li>
        ))}
        {picked.length === 0 && (
          <li className="text-muted self-center text-sm">
            {min === max
              ? `Pick ${max} agents below.`
              : `Pick at least ${min} agents below.`}
          </li>
        )}
      </ul>
      <input
        type="search"
        aria-label="Search agents"
        placeholder="Search agents"
        ref={searchRef}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        className="field"
      />
      <ul className="grid max-h-80 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
        {matches.map((agent) => (
          <li key={agent.id}>
            <button
              type="button"
              disabled={full}
              onClick={() => pick(agent.id)}
              className="border-line hover:border-muted hover:bg-raised flex w-full cursor-pointer items-center gap-3 rounded-lg border p-1.5 text-left transition disabled:cursor-not-allowed disabled:opacity-50"
            >
              <img
                src={agent.iconUrl}
                alt=""
                loading="lazy"
                className="h-9 w-9 rounded-full"
              />
              <span className="font-medium">{agent.name}</span>
              <span className="text-muted ml-auto pr-2 text-xs">
                {agent.element}, {agent.rank}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
