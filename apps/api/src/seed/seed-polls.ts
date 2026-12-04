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
 * Creates the user `seed` and the two starter polls on a database that was never seeded.
 * Does nothing once the seed user exists, so a starter poll an admin deleted stays deleted
 * across deploys.
 */
export async function seedPolls(prisma: PrismaClient): Promise<void> {
  const seeded = await prisma.user.findUnique({
    where: { googleId: SEED_USER.googleId },
  });
  if (seeded) return;
  const author = await prisma.user.create({ data: SEED_USER });
  for (const poll of SEED_POLLS) {
    await prisma.poll.create({
      data: {
        id: poll.id,
        title: poll.title,
        description: poll.description,
        authorId: author.id,
        options: {
          create: poll.options.map((targetId, position) => ({
            targetType: "agent" as const,
            targetId,
            position,
          })),
        },
      },
    });
  }
}
