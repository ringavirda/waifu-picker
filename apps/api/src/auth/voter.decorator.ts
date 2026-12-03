import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { Request } from "express";
import { VOTER_COOKIE } from "./voter.middleware.js";

/** The key votes and likes are stored under: `user:<id>` when signed in, else the anonymous voter cookie. */
export const Voter = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string => {
    const request = context.switchToHttp().getRequest<Request>();
    return request.user
      ? `user:${request.user.id}`
      : request.signedCookies[VOTER_COOKIE];
  },
);
