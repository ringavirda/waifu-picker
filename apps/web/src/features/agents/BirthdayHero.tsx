import {
  formatBirthday,
  type Agent,
  type NextBirthday,
} from "@waifu-picker/zzz";
import { Link } from "react-router";

import { artBackground } from "./art";
import { ElementBadge, RankBadge, TagBadge } from "./badges";

interface Props {
  agent: Agent | null;
  next: NextBirthday | null;
}

export function BirthdayHero({ agent, next }: Props) {
  const label = !next
    ? "Featured agent"
    : next.days === 0
      ? "Birthday today"
      : `Next birthday: ${formatBirthday(next.birthday)}, ${
          next.days === 1 ? "tomorrow" : `in ${next.days} days`
        }`;

  return agent ? (
    <Link
      to={`/agents/${agent.slug}`}
      className="panel group text-fg relative block aspect-[4/5] overflow-hidden hover:no-underline sm:aspect-[4/3]"
      style={artBackground(agent)}
    >
      <img
        src={agent.imageUrl}
        alt={agent.name}
        className="absolute inset-0 h-full w-full object-contain object-bottom pt-4 transition duration-500 group-hover:scale-105"
      />
      <div className="from-page/90 absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-linear-to-t to-transparent p-5 pt-16">
        <div className="space-y-2">
          <p
            className={`w-fit rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-widest uppercase ring-1 ${
              next?.days === 0
                ? "bg-primary text-on-primary ring-primary"
                : "bg-page/80 text-fg ring-line"
            }`}
          >
            {label}
          </p>
          <p className="text-3xl font-bold">{agent.name}</p>
          <div className="flex flex-wrap gap-1.5">
            <ElementBadge agent={agent} />
            <TagBadge>{agent.role}</TagBadge>
          </div>
        </div>
        <RankBadge rank={agent.rank} className="h-12 w-12 text-3xl" />
      </div>
    </Link>
  ) : (
    <div className="panel aspect-[4/5] animate-pulse sm:aspect-[4/3]" />
  );
}
