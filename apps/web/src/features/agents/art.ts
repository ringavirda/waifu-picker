import type { Agent } from "@waifu-picker/zzz";

/** Background of the art box: the agent's accent color fading into the panel. */
export const artBackground = (agent: Agent) => ({
  backgroundImage: `radial-gradient(circle at 50% 35%, ${agent.color}55, transparent 70%), linear-gradient(to bottom, ${agent.color}22, transparent)`,
});
