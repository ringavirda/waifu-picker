import { config } from "dotenv";
import { defineConfig } from "prisma/config";

config({ path: new URL("../../env/local.env", import.meta.url), quiet: true });

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "node dist/seed/main.js" },
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
