import type { Agent } from "@waifu-picker/zzz";

const sizes = {
  sm: "h-7 w-7",
  md: "h-10 w-10",
  fluid: "h-7 w-7 sm:h-10 sm:w-10",
  lg: "h-16 w-16",
};

export function TeamPortraits({
  members,
  agents,
  size,
}: {
  members: string[];
  agents: ReadonlyMap<string, Agent>;
  size: keyof typeof sizes;
}) {
  return (
    <div className="flex -space-x-2">
      {members.map((id) => (
        <img
          key={id}
          src={agents.get(id)?.iconUrl}
          alt={agents.get(id)?.name ?? id}
          title={agents.get(id)?.name ?? id}
          loading="lazy"
          className={`ring-panel rounded-full ring-2 ${sizes[size]}`}
        />
      ))}
    </div>
  );
}
