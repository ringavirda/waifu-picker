import type { Prisma } from "../generated/prisma/client.js";
import type { PollSummary, PollView } from "@waifu-picker/contracts";

export const pollInclude = {
  author: true,
  options: {
    orderBy: { position: "asc" },
    include: { _count: { select: { votes: true } } },
  },
} satisfies Prisma.PollInclude;

export type PollRow = Prisma.PollGetPayload<{ include: typeof pollInclude }>;

export function toSummary(row: PollRow): PollSummary {
  return {
    id: row.id,
    title: row.title,
    author: {
      id: row.author.id,
      name: row.author.name,
      avatarUrl: row.author.avatarUrl,
    },
    options: row.options.map((option) => option.agentId),
    total: row.options.reduce((sum, option) => sum + option._count.votes, 0),
    createdAt: row.createdAt.toISOString(),
  };
}

/** The vote counts of every option, zero included, keyed by agent id. */
export function toTally(row: PollRow): PollView["votes"] {
  return Object.fromEntries(
    row.options.map((option) => [option.agentId, option._count.votes]),
  );
}

export function toView(row: PollRow, myVote: string | null): PollView {
  return {
    ...toSummary(row),
    description: row.description,
    votes: toTally(row),
    myVote,
  };
}
