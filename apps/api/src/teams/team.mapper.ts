import type { Prisma } from "../generated/prisma/client.js";
import type {
  TeamSummary,
  TeamView,
  TeamVoteValue,
} from "@waifu-picker/contracts";

export const teamInclude = {
  author: true,
  members: { orderBy: { position: "asc" } },
} satisfies Prisma.TeamInclude;

export type TeamRow = Prisma.TeamGetPayload<{ include: typeof teamInclude }>;

export function toTeamSummary(row: TeamRow): TeamSummary {
  return {
    id: row.id,
    name: row.name,
    note: row.note,
    author: {
      id: row.author.id,
      name: row.author.name,
      avatarUrl: row.author.avatarUrl,
    },
    members: row.members.map((member) => member.agentId),
    score: row.score,
    createdAt: row.createdAt.toISOString(),
  };
}

export function toTeamView(
  row: TeamRow,
  myVote: TeamVoteValue | null,
): TeamView {
  return { ...toTeamSummary(row), myVote };
}
