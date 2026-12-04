import type { TeamView } from "@waifu-picker/contracts";
import type { Agent } from "@waifu-picker/zzz";

import { TeamPortraits } from "../teams/TeamPortraits";

interface Props {
  teams: TeamView[] | undefined;
  agents: ReadonlyMap<string, Agent>;
  picked: string[];
  onToggle: (id: string) => void;
  min: number;
  max: number;
}

export function TeamPicker({
  teams,
  agents,
  picked,
  onToggle,
  min,
  max,
}: Props) {
  const full = picked.length >= max;

  return (
    <div className="panel space-y-4 p-5 sm:p-6">
      <p className="flex justify-between text-sm font-medium">
        Teams
        <span className="text-muted">
          {picked.length} picked, {min} to {max}
        </span>
      </p>
      {teams?.length === 0 && (
        <p className="text-muted text-sm">No teams yet. Make a team first.</p>
      )}
      <ul className="grid max-h-96 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
        {teams?.map((team) => {
          const on = picked.includes(team.id);
          return (
            <li key={team.id}>
              <button
                type="button"
                aria-label={team.name}
                aria-pressed={on}
                disabled={full && !on}
                onClick={() => onToggle(team.id)}
                className={`hover:bg-raised flex w-full cursor-pointer items-center gap-3 rounded-lg border p-1.5 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  on ? "border-primary bg-primary/10" : "border-line"
                }`}
              >
                <TeamPortraits
                  members={team.members}
                  agents={agents}
                  size="sm"
                />
                <span className="min-w-0 flex-1 truncate font-medium">
                  {team.name}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
