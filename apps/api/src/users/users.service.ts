import { Injectable, NotFoundException } from "@nestjs/common";
import type { Target, UserProfile } from "@waifu-picker/contracts";
import { PrismaService } from "../prisma/prisma.service.js";
import { loadPollTeams, pollInclude, toSummary } from "../polls/poll.mapper.js";
import { teamInclude, toTeamSummary } from "../teams/team.mapper.js";

const PROFILE_COMMENTS = 20;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Builds the public profile of a user: their polls and teams newest first and their last 20 comments.
   *
   * @throws NotFoundException when no user has this id
   */
  async profile(id: string): Promise<UserProfile> {
    const row = await this.prisma.user.findUnique({
      where: { id },
      include: {
        polls: {
          orderBy: { createdAt: "desc" },
          include: pollInclude,
        },
        teams: {
          orderBy: { createdAt: "desc" },
          include: teamInclude,
        },
        comments: { orderBy: { createdAt: "desc" }, take: PROFILE_COMMENTS },
      },
    });
    if (!row) throw new NotFoundException();
    const teams = await loadPollTeams(this.prisma, row.polls);
    const user = { id: row.id, name: row.name, avatarUrl: row.avatarUrl };
    return {
      user,
      polls: row.polls.map((poll) => toSummary(poll, teams)),
      teams: row.teams.map(toTeamSummary),
      comments: row.comments.map((comment) => ({
        id: comment.id,
        target: { type: comment.targetType, id: comment.targetId } as Target,
        author: user,
        text: comment.text,
        createdAt: comment.createdAt.toISOString(),
      })),
    };
  }
}
