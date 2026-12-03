import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ServerEvents } from "@waifu-picker/contracts";
import { LiveService } from "../../src/live/live.service.js";
import {
  createTestApp,
  servicesUp,
  testEnv,
  type TestApp,
} from "../support/app.js";
import { browser } from "../support/people.js";

describe.skipIf(!servicesUp)("likes", () => {
  let node: TestApp;
  let live: LiveService;
  const agentId = String(200000 + Math.floor(Math.random() * 99999));

  beforeAll(async () => {
    node = await createTestApp({ env: testEnv({ TEST_LOGIN: "1" }) });
    live = node.app.get(LiveService);
  });

  afterAll(async () => {
    await node.close();
  });

  it("like twice keeps one like, unlike removes it", async () => {
    const fan = browser(node);
    const path = `/api/likes/agent/${agentId}`;
    expect((await fan.get(path)).body).toEqual({ count: 0, liked: false });
    expect((await fan.put(path)).body).toEqual({ count: 1, liked: true });
    expect((await fan.put(path)).body).toEqual({ count: 1, liked: true });
    expect((await browser(node).get(path)).body).toEqual({
      count: 1,
      liked: false,
    });
    expect((await fan.delete(path)).body).toEqual({ count: 0, liked: false });
    expect((await fan.delete(path)).body).toEqual({ count: 0, liked: false });
  });

  it("a like emits likes:changed with the new count", async () => {
    const id = String(300000 + Math.floor(Math.random() * 99999));
    const emit = vi.spyOn(live, "emit");
    await browser(node).put(`/api/likes/agent/${id}`).expect(200);
    await browser(node).put(`/api/likes/agent/${id}`).expect(200);
    expect(emit).toHaveBeenLastCalledWith(
      `agent:${id}`,
      ServerEvents.likesChanged,
      { target: { type: "agent", id }, count: 2 },
    );
    emit.mockRestore();
  });
});
