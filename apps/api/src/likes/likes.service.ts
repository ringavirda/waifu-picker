import { Injectable, NotFoundException } from "@nestjs/common";
import {
  Target,
  rooms,
  ServerEvents,
  type LikeState,
} from "@waifu-picker/contracts";
import { LiveService } from "../live/live.service.js";
import { PrismaService } from "../prisma/prisma.service.js";

@Injectable()
export class LikesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly live: LiveService,
  ) {}

  /** @throws NotFoundException the type or id is malformed, the type is team, or the poll does not exist */
  async state(type: string, id: string, voter: string): Promise<LikeState> {
    const target = await this.parse(type, id);
    return this.read(target, voter);
  }

  /** Likes as `voter`; liking twice keeps one like. Announces the count only when it changed. */
  async like(type: string, id: string, voter: string): Promise<LikeState> {
    const target = await this.parse(type, id);
    const { count } = await this.prisma.like.createMany({
      data: [{ targetType: target.type, targetId: target.id, voterKey: voter }],
      skipDuplicates: true,
    });
    return this.settle(target, voter, count > 0);
  }

  /** Removes the like of `voter`, if any. Announces the count only when it changed. */
  async unlike(type: string, id: string, voter: string): Promise<LikeState> {
    const target = await this.parse(type, id);
    const { count } = await this.prisma.like.deleteMany({
      where: { targetType: target.type, targetId: target.id, voterKey: voter },
    });
    return this.settle(target, voter, count > 0);
  }

  private async settle(
    target: Target,
    voter: string,
    changed: boolean,
  ): Promise<LikeState> {
    const state = await this.read(target, voter);
    if (changed)
      this.live.emit(rooms.target(target), ServerEvents.likesChanged, {
        target,
        count: state.count,
      });
    return state;
  }

  private async read(target: Target, voter: string): Promise<LikeState> {
    const [count, mine] = await Promise.all([
      this.prisma.like.count({
        where: { targetType: target.type, targetId: target.id },
      }),
      this.prisma.like.count({
        where: {
          targetType: target.type,
          targetId: target.id,
          voterKey: voter,
        },
      }),
    ]);
    return { count, liked: mine > 0 };
  }

  private async parse(type: string, id: string): Promise<Target> {
    const parsed = Target.safeParse({ type, id });
    if (!parsed.success) throw new NotFoundException();
    const target = parsed.data;
    if (target.type === "team") throw new NotFoundException();
    if (target.type === "poll") {
      const poll = await this.prisma.poll.findUnique({
        where: { id: target.id },
        select: { id: true },
      });
      if (!poll) throw new NotFoundException();
    }
    return target;
  }
}
