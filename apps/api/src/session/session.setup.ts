import { StandardSchemaValidationPipe } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import cookieParser from "cookie-parser";
import session from "express-session";
import passport from "passport";
import type { Env } from "../config/env.js";
import { voterMiddleware } from "../auth/voter.middleware.js";

export const SESSION_COOKIE = "waifu.sid";
export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

/**
 * Wires the express layer of the api: the `api` prefix, proxy trust, signed cookies,
 * the session on `store`, passport, the voter cookie and body validation.
 *
 * @param store session store; valkey in production, memory in tests
 */
export function configureApp(
  app: NestExpressApplication,
  env: Env,
  store: session.Store,
) {
  app.setGlobalPrefix("api");
  app.set("trust proxy", "loopback, uniquelocal");
  app.use(cookieParser(env.cookieSecret));
  app.use(
    session({
      name: SESSION_COOKIE,
      store,
      secret: env.sessionSecret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: "auto",
        maxAge: SESSION_TTL_SECONDS * 1000,
      },
    }),
  );
  app.use(passport.initialize());
  app.use(passport.session());
  app.use("/api", voterMiddleware);
  app.useGlobalPipes(new StandardSchemaValidationPipe());
}
