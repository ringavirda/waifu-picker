import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  POLL_ID_PATTERN,
  rooms,
  ServerEvents,
  type CreatePollBody,
  type PollSummary,
  type PollView,
  type SessionUser,
} from "@waifu-picker/contracts";
import { LiveService } from "../live/live.service.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { isUniqueViolation, withShortId } from "../prisma/short-id.js";
import {
  loadPollTeams,
  pollInclude,
  toSummary,
  toTally,
  toView,
  type PollRow,
} from "./poll.mapper.js";

@Injectable()
export class PollsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly live: LiveService,
  ) {}

  async list(): Promise<PollSummary[]> {
    const rows = await this.prisma.poll.findMany({
      include: pollInclude,
      orderBy: { createdAt: "desc" },
    });
    const teams = await loadPollTeams(this.prisma, rows);
    return rows.map((row) => toSummary(row, teams));
  }

  /** @throws NotFoundException when the id is malformed or unknown */
  async get(id: string, voter: string): Promise<PollView> {
    const row = await this.find(id);
    return toView(
      row,
      await loadPollTeams(this.prisma, [row]),
      await this.myVote(row.id, voter),
    );
  }

  /**
   * Creates the poll with a fresh eight-character id and announces it to the poll list.
   *
   * @throws BadRequestException a team option does not exist
   */
  async create(author: SessionUser, body: CreatePollBody): Promise<PollView> {
    if (body.kind === "team") {
      const found = await this.prisma.team.count({
        where: { id: { in: body.options } },
      });
      if (found < body.options.length)
        throw new BadRequestException("Not a team");
    }
    const row = await withShortId("poll", (id) =>
      this.prisma.poll.create({
        data: {
          id,
          title: body.title,
          description: body.description?.trim() || null,
          authorId: author.id,
          options: {
            create: body.options.map((targetId, position) => ({
              targetType: body.kind,
              targetId,
              position,
            })),
          },
        },
        include: pollInclude,
      }),
    );
    const teams = await loadPollTeams(this.prisma, [row]);
    this.live.emit(
      rooms.polls,
      ServerEvents.pollCreated,
      toSummary(row, teams),
    );
    return toView(row, teams, null);
  }

  /**
   * Records the voter's single vote. The unique constraint on (poll, voter) is
   * what refuses a second vote, so parallel requests cannot both succeed.
   *
   * @throws NotFoundException unknown poll
   * @throws BadRequestException the target is not one of the poll's options
   * @throws ConflictException the voter already voted
   */
  async vote(id: string, optionId: string, voter: string): Promise<PollView> {
    const poll = await this.find(id);
    const option = poll.options.find(
      (candidate) => candidate.targetId === optionId,
    );
    if (!option) throw new BadRequestException("Not an option of this poll");
    try {
      await this.prisma.vote.create({
        data: { pollId: poll.id, optionId: option.id, voterKey: voter },
      });
    } catch (error) {
      if (isUniqueViolation(error))
        throw new ConflictException("Already voted");
      throw error;
    }
    const fresh = await this.find(id);
    const results = {
      pollId: fresh.id,
      votes: toTally(fresh),
      total: fresh.options.reduce((sum, item) => sum + item._count.votes, 0),
    };
    this.live.emit(`poll:${fresh.id}`, ServerEvents.pollResults, results);
    return toView(fresh, await loadPollTeams(this.prisma, [fresh]), optionId);
  }

  /**
   * Deletes the poll with its votes, likes and comments in one transaction.
   *
   * @throws NotFoundException unknown poll
   * @throws ForbiddenException the user is neither the author nor an admin
   */
  async remove(id: string, user: SessionUser): Promise<void> {
    const poll = await this.find(id);
    if (poll.author.id !== user.id && !user.isAdmin)
      throw new ForbiddenException();
    await this.prisma.$transaction([
      this.prisma.like.deleteMany({
        where: { targetType: "poll", targetId: poll.id },
      }),
      this.prisma.comment.deleteMany({
        where: { targetType: "poll", targetId: poll.id },
      }),
      this.prisma.poll.delete({ where: { id: poll.id } }),
    ]);
    this.live.emit(rooms.polls, ServerEvents.pollDeleted, { id: poll.id });
    this.live.emit(`poll:${poll.id}`, ServerEvents.pollDeleted, {
      id: poll.id,
    });
  }

  private async find(id: string): Promise<PollRow> {
    if (!POLL_ID_PATTERN.test(id)) throw new NotFoundException();
    const row = await this.prisma.poll.findUnique({
      where: { id },
      include: pollInclude,
    });
    if (!row) throw new NotFoundException();
    return row;
  }

  private async myVote(pollId: string, voter: string): Promise<string | null> {
    const vote = await this.prisma.vote.findUnique({
      where: { pollId_voterKey: { pollId, voterKey: voter } },
      include: { option: true },
    });
    return vote?.option.targetId ?? null;
  }
}
