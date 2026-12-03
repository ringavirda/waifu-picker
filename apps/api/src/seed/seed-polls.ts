import type { PrismaClient } from "../generated/prisma/client.js";

const SEED_USER = { googleId: "seed", name: "Waifu Picker" };

const SEED_POLLS = [
  {
    id: "seed0001",
    title: "Who carries the squad?",
    description: "Pick the agent you would never bench.",
    options: ["1011", "1151", "1191", "1211"],
  },
  {
    id: "seed0002",
    title: "Best agent to start with",
    description: "A new Proxy asks. Be kind.",
    options: ["1141", "1181", "1311", "1331", "1371"],
  },
];

/**
 * Makes sure the user `seed` and the two starter polls exist. Safe to run any number of
 * times: the polls have fixed ids, and votes already cast are left alone.
 */
export async function seedPolls(prisma: PrismaClient): Promise<void> {
  const author = await prisma.user.upsert({
    where: { googleId: SEED_USER.googleId },
    update: { name: SEED_USER.name },
    create: SEED_USER,
  });
  for (const poll of SEED_POLLS) {
    await prisma.poll.upsert({
      where: { id: poll.id },
      update: { title: poll.title, description: poll.description },
      create: {
        id: poll.id,
        title: poll.title,
        description: poll.description,
        authorId: author.id,
        options: {
          create: poll.options.map((agentId, position) => ({
            agentId,
            position,
          })),
        },
      },
    });
  }
}
