import { Injectable } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy, type Profile } from "passport-google-oauth20";
import type { SessionUser } from "@waifu-picker/contracts";
import { AuthService } from "./auth.service.js";

/**
 * Google sign-in. The relative callback URL is resolved from Host and X-Forwarded-Proto,
 * so one build serves dev, a local cluster and the live site.
 */
@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, "google") {
  constructor(
    clientId: string,
    clientSecret: string,
    private readonly auth: AuthService,
  ) {
    super({
      clientID: clientId,
      clientSecret,
      callbackURL: "/api/auth/google/callback",
      proxy: true,
      state: true,
      scope: ["profile"],
    });
  }

  validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
  ): Promise<SessionUser> {
    return this.auth.validate(profile);
  }
}
