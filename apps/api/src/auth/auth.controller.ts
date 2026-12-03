import {
  Controller,
  type ExecutionContext,
  Get,
  HttpCode,
  Injectable,
  Post,
  Req,
  Res,
  ServiceUnavailableException,
  UseGuards,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import type { Request, Response } from "express";
import type { MeResponse, SessionUser } from "@waifu-picker/contracts";
import { SESSION_COOKIE } from "../session/session.setup.js";
import { AuthService, safeReturnTo } from "./auth.service.js";
import { CurrentUser } from "./current-user.decorator.js";

const RETURN_TO = "returnTo";

@Injectable()
class GoogleGuard extends AuthGuard("google") {
  constructor(private readonly auth: AuthService) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (!this.auth.loginEnabled) {
      throw new ServiceUnavailableException(
        "Login is not configured on this server",
      );
    }
    const request = context.switchToHttp().getRequest<Request>();
    if (typeof request.query[RETURN_TO] === "string") {
      request.session[RETURN_TO] = safeReturnTo(request.query[RETURN_TO]);
    }
    // req.login regenerates the session, so the target is read before it
    const target = request.session[RETURN_TO];
    const allowed = (await super.canActivate(context)) as boolean;
    await super.logIn(request);
    request.session[RETURN_TO] = target;
    return allowed;
  }
}

declare module "express-session" {
  interface SessionData {
    returnTo?: string;
  }
}

@Controller()
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get("me")
  me(@CurrentUser() user: SessionUser | undefined): MeResponse {
    return { user: user ?? null, loginEnabled: this.auth.loginEnabled };
  }

  @Get("auth/google")
  @UseGuards(GoogleGuard)
  login() {}

  @Get("auth/google/callback")
  @UseGuards(GoogleGuard)
  callback(@Req() request: Request, @Res() response: Response) {
    const target = safeReturnTo(request.session[RETURN_TO]);
    delete request.session[RETURN_TO];
    response.redirect(target);
  }

  @Post("auth/logout")
  @HttpCode(204)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    await new Promise<void>((resolve) =>
      request.session.destroy(() => resolve()),
    );
    response.clearCookie(SESSION_COOKIE);
  }
}
