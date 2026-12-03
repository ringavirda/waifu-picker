import { randomInt } from "node:crypto";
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
import {
  pollInclude,
  toSummary,
  toTally,
  toView,
  type PollRow,
} from "./poll.mapper.js";

const ID_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
const ID_ATTEMPTS = 5;

function newPollId(): string {
  let id = "";
  for (let i = 0; i < 8; i++) id += ID_ALPHABET[randomInt(ID_ALPHABET.length)];
  return id;
}

function isUniqueViolation(error: unknown): boolean {
  return (error as { code?: string }).code === "P2002";
}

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
    return rows.map(toSummary);
  }

  /** @throws NotFoundException when the id is malformed or unknown */
  async get(id: string, voter: string): Promise<PollView> {
    const row = await this.find(id);
    return toView(row, await this.myVote(row.id, voter));
  }

  /** Creates the poll with a fresh eight-character id and announces it to the poll list. */
  async create(author: SessionUser, body: CreatePollBody): Promise<PollView> {
    for (let attempt = 0; attempt < ID_ATTEMPTS; attempt++) {
      try {
        const row = await this.prisma.poll.create({
          data: {
            id: newPollId(),
            title: body.title,
            description: body.description?.trim() || null,
            authorId: author.id,
            options: {
              create: body.options.map((agentId, position) => ({
                agentId,
                position,
              })),
            },
          },
          include: pollInclude,
        });
        this.live.emit(rooms.polls, ServerEvents.pollCreated, toSummary(row));
        return toView(row, null);
      } catch (error) {
        if (!isUniqueViolation(error)) throw error;
      }
    }
    throw new ConflictException("Could not allocate a poll id");
  }

  /**
   * Records the voter's single vote. The unique constraint on (poll, voter) is
   * what refuses a second vote, so parallel requests cannot both succeed.
   *
   * @throws NotFoundException unknown poll
   * @throws BadRequestException the agent is not one of the poll's options
   * @throws ConflictException the voter already voted
   */
  async vote(id: string, agentId: string, voter: string): Promise<PollView> {
    const poll = await this.find(id);
    const option = poll.options.find(
      (candidate) => candidate.agentId === agentId,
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
      total: toSummary(fresh).total,
    };
    this.live.emit(`poll:${fresh.id}`, ServerEvents.pollResults, results);
    return toView(fresh, agentId);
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
    return vote?.option.agentId ?? null;
  }
}
