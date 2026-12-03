import { randomUUID } from "node:crypto";
import request from "supertest";
import type { TestApp } from "./app.js";

/** A browser: its own cookie jar against `node.app`. */
export function browser(node: TestApp) {
  return request.agent(node.app.getHttpServer());
}

/** A browser signed in through test login as a fresh user named `<prefix>-<random>`. */
export async function signedIn(node: TestApp, prefix = "user") {
  const name = `${prefix}-${randomUUID().slice(0, 8)}`;
  const agent = browser(node);
  await agent.post("/api/auth/test-login").send({ name }).expect(204);
  return { agent, name, googleId: `test:${name}` };
}

/** Two agent ids no seed poll uses together, enough for a poll. */
export const OPTIONS = ["1011", "1151", "1191"];
