import { Injectable, NotFoundException } from "@nestjs/common";
import type { Target, UserProfile } from "@waifu-picker/contracts";
import { PrismaService } from "../prisma/prisma.service.js";

const PROFILE_COMMENTS = 20;

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Builds the public profile of a user: their polls newest first and their last 20 comments.
   *
   * @throws NotFoundException when no user has this id
   */
  async profile(id: string): Promise<UserProfile> {
    const row = await this.prisma.user.findUnique({
      where: { id },
      include: {
        polls: {
          orderBy: { createdAt: "desc" },
          include: {
            options: { orderBy: { position: "asc" } },
            _count: { select: { votes: true } },
          },
        },
        comments: { orderBy: { createdAt: "desc" }, take: PROFILE_COMMENTS },
      },
    });
    if (!row) throw new NotFoundException();
    const user = { id: row.id, name: row.name, avatarUrl: row.avatarUrl };
    return {
      user,
      polls: row.polls.map((poll) => ({
        id: poll.id,
        title: poll.title,
        author: user,
        options: poll.options.map((option) => option.agentId),
        total: poll._count.votes,
        createdAt: poll.createdAt.toISOString(),
      })),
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
