import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  rooms,
  ServerEvents,
  Target,
  type CommentView,
  type SessionUser,
} from "@waifu-picker/contracts";
import { LiveService } from "../live/live.service.js";
import { PrismaService } from "../prisma/prisma.service.js";

const LIST_LIMIT = 50;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface CommentRow {
  id: string;
  targetType: Target["type"];
  targetId: string;
  text: string;
  createdAt: Date;
  author: { id: string; name: string; avatarUrl: string | null };
}

function toView(row: CommentRow): CommentView {
  return {
    id: row.id,
    target: { type: row.targetType, id: row.targetId } as Target,
    author: {
      id: row.author.id,
      name: row.author.name,
      avatarUrl: row.author.avatarUrl,
    },
    text: row.text,
    createdAt: row.createdAt.toISOString(),
  };
}

@Injectable()
export class CommentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly live: LiveService,
  ) {}

  /**
   * Lists the newest 50 comments on a target, newest first.
   *
   * @throws NotFoundException the type or id is malformed, or the poll or team does not exist
   */
  async list(type: string, id: string): Promise<CommentView[]> {
    const target = await this.parse(type, id);
    const rows = await this.prisma.comment.findMany({
      where: { targetType: target.type, targetId: target.id },
      orderBy: { createdAt: "desc" },
      take: LIST_LIMIT,
      include: { author: true },
    });
    return rows.map(toView);
  }

  /**
   * Adds a comment by `user` and announces it to the target's room.
   *
   * @throws NotFoundException the type or id is malformed, or the poll or team does not exist
   */
  async add(
    type: string,
    id: string,
    user: SessionUser,
    text: string,
  ): Promise<CommentView> {
    const target = await this.parse(type, id);
    const row = await this.prisma.comment.create({
      data: {
        targetType: target.type,
        targetId: target.id,
        authorId: user.id,
        text,
      },
      include: { author: true },
    });
    const view = toView(row);
    this.live.emit(rooms.target(target), ServerEvents.commentAdded, view);
    return view;
  }

  /**
   * Deletes a comment and announces it to the target's room.
   *
   * @throws NotFoundException unknown comment
   * @throws ForbiddenException the user is neither the author nor an admin
   */
  async remove(id: string, user: SessionUser): Promise<void> {
    if (!UUID_PATTERN.test(id)) throw new NotFoundException();
    const row = await this.prisma.comment.findUnique({ where: { id } });
    if (!row) throw new NotFoundException();
    if (row.authorId !== user.id && !user.isAdmin)
      throw new ForbiddenException();
    await this.prisma.comment.deleteMany({ where: { id } });
    const target = { type: row.targetType, id: row.targetId } as Target;
    this.live.emit(rooms.target(target), ServerEvents.commentDeleted, {
      target,
      id,
    });
  }

  private async parse(type: string, id: string): Promise<Target> {
    const parsed = Target.safeParse({ type, id });
    if (!parsed.success) throw new NotFoundException();
    const target = parsed.data;
    if (target.type === "poll") {
      const poll = await this.prisma.poll.findUnique({
        where: { id: target.id },
        select: { id: true },
      });
      if (!poll) throw new NotFoundException();
    }
    if (target.type === "team") {
      const team = await this.prisma.team.findUnique({
        where: { id: target.id },
        select: { id: true },
      });
      if (!team) throw new NotFoundException();
    }
    return target;
  }
}
