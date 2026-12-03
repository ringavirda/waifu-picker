import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

export const VOTER_COOKIE = "waifu.voter";

const YEAR_MS = 365 * 24 * 60 * 60 * 1000;

/**
 * Gives every request an anonymous voter key. Needs cookie-parser with a secret before it.
 * A missing cookie, or one whose signature fails, is replaced by a new `anon:<uuid>`
 * (signed, httpOnly, lax, one year, Secure exactly when the request came over https).
 */
export function voterMiddleware(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  const current = request.signedCookies[VOTER_COOKIE];
  if (typeof current !== "string" || !current.startsWith("anon:")) {
    const key = `anon:${randomUUID()}`;
    response.cookie(VOTER_COOKIE, key, {
      signed: true,
      httpOnly: true,
      sameSite: "lax",
      secure: request.secure,
      maxAge: YEAR_MS,
    });
    request.signedCookies[VOTER_COOKIE] = key;
  }
  next();
}
