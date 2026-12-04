import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  rooms,
  ServerEvents,
  TEAM_ID_PATTERN,
  type CreateTeamBody,
  type SessionUser,
  type TeamView,
  type TeamVoteValue,
} from "@waifu-picker/contracts";
import { LiveService } from "../live/live.service.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { withShortId } from "../prisma/short-id.js";
import {
  teamInclude,
  toTeamSummary,
  toTeamView,
  type TeamRow,
} from "./team.mapper.js";

@Injectable()
export class TeamsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly live: LiveService,
  ) {}

  /** Every team by score, ties newest first, each with `voter`'s vote. */
  async list(voter: string): Promise<TeamView[]> {
    const rows = await this.prisma.team.findMany({
      include: teamInclude,
      orderBy: [{ score: "desc" }, { createdAt: "desc" }],
    });
    const votes = await this.prisma.teamVote.findMany({
      where: { voterKey: voter },
    });
    const mine = new Map(votes.map((vote) => [vote.teamId, vote.value]));
    return rows.map((row) =>
      toTeamView(row, (mine.get(row.id) as TeamVoteValue | undefined) ?? null),
    );
  }

  /** @throws NotFoundException when the id is malformed or unknown */
  async get(id: string, voter: string): Promise<TeamView> {
    const row = await this.find(id);
    return toTeamView(row, await this.myVote(row.id, voter));
  }

  /** Creates the team with a fresh eight-character id and announces it to the team list. */
  async create(author: SessionUser, body: CreateTeamBody): Promise<TeamView> {
    const row = await withShortId("team", (id) =>
      this.prisma.team.create({
        data: {
          id,
          name: body.name,
          note: body.note ?? null,
          authorId: author.id,
          members: {
            create: body.members.map((agentId, position) => ({
              agentId,
              position,
            })),
          },
        },
        include: teamInclude,
      }),
    );
    this.live.emit(rooms.teams, ServerEvents.teamCreated, toTeamSummary(row));
    return toTeamView(row, null);
  }

  /**
   * Sets, switches or clears the voter's vote and keeps `Team.score` equal to the sum of the
   * vote rows. The team row is locked for the transaction, so parallel requests of one voter
   * apply one after another. Announces the score only when it moved.
   *
   * @param value 1, -1, or null to clear the vote
   * @throws NotFoundException when the id is malformed or unknown
   */
  async vote(
    id: string,
    value: TeamVoteValue | null,
    voter: string,
  ): Promise<TeamView> {
    if (!TEAM_ID_PATTERN.test(id)) throw new NotFoundException();
    const delta = await this.prisma.$transaction(async (tx) => {
      const locked = await tx.$queryRaw<
        { id: string }[]
      >`SELECT id FROM "Team" WHERE id = ${id} FOR UPDATE`;
      if (locked.length === 0) throw new NotFoundException();
      const where = { teamId_voterKey: { teamId: id, voterKey: voter } };
      const existing = await tx.teamVote.findUnique({ where });
      const change = (value ?? 0) - (existing?.value ?? 0);
      if (change === 0) return 0;
      if (value === null) await tx.teamVote.delete({ where });
      else if (existing) await tx.teamVote.update({ where, data: { value } });
      else
        await tx.teamVote.create({
          data: { teamId: id, voterKey: voter, value },
        });
      await tx.team.update({
        where: { id },
        data: { score: { increment: change } },
      });
      return change;
    });
    const row = await this.find(id);
    if (delta !== 0) {
      const score = { teamId: row.id, score: row.score };
      this.live.emit(rooms.teams, ServerEvents.teamScore, score);
      this.live.emit(`team:${row.id}`, ServerEvents.teamScore, score);
    }
    return toTeamView(row, await this.myVote(row.id, voter));
  }

  /**
   * Deletes the team with its votes, members and comments.
   *
   * @throws NotFoundException unknown team
   * @throws ForbiddenException the user is neither the author nor an admin
   * @throws ConflictException a poll uses the team as an option
   */
  async remove(id: string, user: SessionUser): Promise<void> {
    const team = await this.find(id);
    if (team.author.id !== user.id && !user.isAdmin)
      throw new ForbiddenException();
    const used = await this.prisma.pollOption.count({
      where: { targetType: "team", targetId: team.id },
    });
    if (used > 0) throw new ConflictException("A poll uses this team");
    await this.prisma.$transaction([
      this.prisma.comment.deleteMany({
        where: { targetType: "team", targetId: team.id },
      }),
      this.prisma.team.delete({ where: { id: team.id } }),
    ]);
    this.live.emit(rooms.teams, ServerEvents.teamDeleted, { id: team.id });
    this.live.emit(`team:${team.id}`, ServerEvents.teamDeleted, {
      id: team.id,
    });
  }

  private async find(id: string): Promise<TeamRow> {
    if (!TEAM_ID_PATTERN.test(id)) throw new NotFoundException();
    const row = await this.prisma.team.findUnique({
      where: { id },
      include: teamInclude,
    });
    if (!row) throw new NotFoundException();
    return row;
  }

  private async myVote(
    teamId: string,
    voter: string,
  ): Promise<TeamVoteValue | null> {
    const vote = await this.prisma.teamVote.findUnique({
      where: { teamId_voterKey: { teamId, voterKey: voter } },
    });
    return (vote?.value as TeamVoteValue | undefined) ?? null;
  }
}
