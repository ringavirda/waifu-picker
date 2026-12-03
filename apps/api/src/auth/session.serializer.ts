import { Inject, Injectable } from "@nestjs/common";
import { PassportSerializer } from "@nestjs/passport";
import type { SessionUser } from "@waifu-picker/contracts";
import { ENV, type Env } from "../config/env.js";
import { PrismaService } from "../prisma/prisma.service.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    // eslint-disable-next-line @typescript-eslint/no-empty-object-type
    interface User extends SessionUser {}
  }
}

@Injectable()
export class SessionSerializer extends PassportSerializer {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(ENV) private readonly env: Env,
  ) {
    super();
  }

  serializeUser(
    user: SessionUser,
    done: (err: Error | null, id?: string) => void,
  ) {
    done(null, user.id);
  }

  async deserializeUser(
    id: string,
    done: (err: Error | null, user?: SessionUser | false) => void,
  ) {
    try {
      const row = await this.prisma.user.findUnique({ where: { id } });
      done(
        null,
        row
          ? {
              id: row.id,
              name: row.name,
              avatarUrl: row.avatarUrl,
              isAdmin: this.env.adminGoogleIds.includes(row.googleId),
            }
          : false,
      );
    } catch (error) {
      done(error as Error);
    }
  }
}
