import { Inject, Injectable, Logger } from "@nestjs/common";
import type { SessionUser } from "@waifu-picker/contracts";
import { ENV, type Env } from "../config/env.js";
import { PrismaService } from "../prisma/prisma.service.js";

const SAFE_RETURN_TO = /^\/(?![/\\])/;

function hasUnsafeCharacter(value: string): boolean {
  return [...value].some(
    (char) => char === "\\" || char <= "\u001f" || char === "\u007f",
  );
}

/**
 * Keeps a post-login redirect target only when it is a path on this site.
 *
 * @param value the raw `returnTo` query value
 * @returns `value` when it starts with a single `/` and holds no backslash or control
 * character, else `/`
 */
export function safeReturnTo(value: unknown): string {
  return typeof value === "string" &&
    SAFE_RETURN_TO.test(value) &&
    !hasUnsafeCharacter(value)
    ? value
    : "/";
}

/** The parts of a Google profile the app reads. */
export interface GoogleProfile {
  id: string;
  displayName: string;
  photos?: Array<{ value: string }>;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger("auth");

  constructor(
    private readonly prisma: PrismaService,
    @Inject(ENV) private readonly env: Env,
  ) {}

  /** Whether both Google values are set, so the login route can work. */
  get loginEnabled(): boolean {
    return Boolean(this.env.googleClientId && this.env.googleClientSecret);
  }

  /**
   * Finds or creates the user of a Google profile, refreshing name and avatar.
   * Logs `login <googleId> <name>`.
   */
  async validate(profile: GoogleProfile): Promise<SessionUser> {
    const name = profile.displayName || "Anonymous";
    const avatarUrl = profile.photos?.[0]?.value ?? null;
    const row = await this.prisma.user.upsert({
      where: { googleId: profile.id },
      update: { name, avatarUrl },
      create: { googleId: profile.id, name, avatarUrl },
    });
    this.logger.log(`login ${profile.id} ${row.name}`);
    return {
      id: row.id,
      name: row.name,
      avatarUrl: row.avatarUrl,
      isAdmin: this.env.adminGoogleIds.includes(row.googleId),
    };
  }
}
