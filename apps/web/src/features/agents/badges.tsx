import type { Agent } from "@waifu-picker/zzz";

const elementClass: Record<string, string> = {
  physical:
    "bg-element-physical/15 text-element-physical ring-element-physical/40",
  fire: "bg-element-fire/15 text-element-fire ring-element-fire/40",
  ice: "bg-element-ice/15 text-element-ice ring-element-ice/40",
  electric:
    "bg-element-electric/15 text-element-electric ring-element-electric/40",
  ether: "bg-element-ether/15 text-element-ether ring-element-ether/40",
  wind: "bg-element-wind/15 text-element-wind ring-element-wind/40",
  lumen: "bg-element-lumen/15 text-element-lumen ring-element-lumen/40",
};

const badge =
  "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1";

export function ElementBadge({ agent }: { agent: Agent }) {
  return (
    <span
      className={`${badge} ${elementClass[agent.elementSlug] ?? "bg-raised text-fg ring-line"}`}
    >
      {agent.element}
    </span>
  );
}

export function TagBadge({ children }: { children: string }) {
  return (
    <span className={`${badge} bg-raised text-fg ring-line`}>{children}</span>
  );
}

const rankClass = {
  S: "bg-rank-s text-black",
  A: "bg-rank-a text-white",
};

export function RankBadge({
  rank,
  className = "h-9 w-9 text-xl",
}: {
  rank: Agent["rank"];
  className?: string;
}) {
  return (
    <span
      title={`Rank ${rank}`}
      className={`inline-flex shrink-0 items-center justify-center rounded-lg font-black italic shadow-lg ${rankClass[rank]} ${className}`}
    >
      {rank}
    </span>
  );
}
