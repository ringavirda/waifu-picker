import type { Prisma } from "../generated/prisma/client.js";
import type {
  PollKind,
  PollSummary,
  PollTeam,
  PollView,
} from "@waifu-picker/contracts";
import type { PrismaService } from "../prisma/prisma.service.js";

export const pollInclude = {
  author: true,
  options: {
    orderBy: { position: "asc" },
    include: { _count: { select: { votes: true } } },
  },
} satisfies Prisma.PollInclude;

export type PollRow = Prisma.PollGetPayload<{ include: typeof pollInclude }>;

export type PollTeams = ReadonlyMap<string, PollTeam>;

/** Loads every team used as an option by `rows` in one query, keyed by team id. Empty when no row has team options. */
export async function loadPollTeams(
  prisma: PrismaService,
  rows: PollRow[],
): Promise<PollTeams> {
  const ids = rows.flatMap((row) =>
    row.options
      .filter((option) => option.targetType === "team")
      .map((option) => option.targetId),
  );
  if (ids.length === 0) return new Map();
  const teams = await prisma.team.findMany({
    where: { id: { in: ids } },
    include: { members: { orderBy: { position: "asc" } } },
  });
  return new Map(
    teams.map((team) => [
      team.id,
      {
        id: team.id,
        name: team.name,
        members: team.members.map((member) => member.agentId),
      },
    ]),
  );
}

/** `teams` lists the team options in option order and skips teams missing from `teams`; it is `[]` for an agent poll. */
export function toSummary(row: PollRow, teams: PollTeams): PollSummary {
  const kind: PollKind =
    row.options[0]?.targetType === "team" ? "team" : "agent";
  return {
    id: row.id,
    title: row.title,
    author: {
      id: row.author.id,
      name: row.author.name,
      avatarUrl: row.author.avatarUrl,
    },
    kind,
    options: row.options.map((option) => option.targetId),
    teams:
      kind === "team"
        ? row.options.flatMap((option) => teams.get(option.targetId) ?? [])
        : [],
    total: row.options.reduce((sum, option) => sum + option._count.votes, 0),
    createdAt: row.createdAt.toISOString(),
  };
}

/** The vote counts of every option, zero included, keyed by target id. */
export function toTally(row: PollRow): PollView["votes"] {
  return Object.fromEntries(
    row.options.map((option) => [option.targetId, option._count.votes]),
  );
}

export function toView(
  row: PollRow,
  teams: PollTeams,
  myVote: string | null,
): PollView {
  return {
    ...toSummary(row, teams),
    description: row.description,
    votes: toTally(row),
    myVote,
  };
}
