import { z } from "zod";

const blankToUndefined = (value: unknown) => (value === "" ? undefined : value);

const optionalString = z.preprocess(blankToUndefined, z.string().optional());

const EnvSchema = z
  .object({
    PORT: z.coerce.number().int().min(0).default(3000),
    PUBLIC_URL: z.url().default("http://localhost:8080"),
    DATABASE_URL: z.string().min(1),
    VALKEY_URL: z.string().min(1),
    SESSION_SECRET: z.string().min(1),
    COOKIE_SECRET: z.string().min(1),
    TEST_LOGIN: z.string().optional(),
    GOOGLE_CLIENT_ID: optionalString,
    GOOGLE_CLIENT_SECRET: optionalString,
    ADMIN_GOOGLE_IDS: z.string().optional(),
  })
  .transform((raw) => ({
    port: raw.PORT,
    publicUrl: raw.PUBLIC_URL,
    databaseUrl: raw.DATABASE_URL,
    valkeyUrl: raw.VALKEY_URL,
    sessionSecret: raw.SESSION_SECRET,
    cookieSecret: raw.COOKIE_SECRET,
    testLogin: raw.TEST_LOGIN === "1",
    googleClientId: raw.GOOGLE_CLIENT_ID,
    googleClientSecret: raw.GOOGLE_CLIENT_SECRET,
    adminGoogleIds: (raw.ADMIN_GOOGLE_IDS ?? "")
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean),
  }))
  .superRefine((env, ctx) => {
    if (new URL(env.publicUrl).protocol !== "https:") return;
    if (env.testLogin) {
      ctx.addIssue({
        code: "custom",
        message: "TEST_LOGIN must be off when PUBLIC_URL is https",
      });
    }
    for (const [name, secret] of [
      ["SESSION_SECRET", env.sessionSecret],
      ["COOKIE_SECRET", env.cookieSecret],
    ]) {
      if (secret.length < 32 || secret.startsWith("local-only")) {
        ctx.addIssue({
          code: "custom",
          message: `${name} must be at least 32 characters and not local-only when PUBLIC_URL is https`,
        });
      }
    }
  });

/** Settings of the api, read once at boot. */
export type Env = z.output<typeof EnvSchema>;

/** Injection token of the parsed {@link Env}. */
export const ENV = Symbol("ENV");

/**
 * Parses the process environment into {@link Env}.
 * Blank Google values count as unset. TEST_LOGIN is on only for the value "1".
 *
 * @param source raw variables, `process.env` by default
 * @throws Error when a value is missing or malformed, or when PUBLIC_URL is https
 * together with TEST_LOGIN=1 or a short or `local-only` session or cookie secret
 */
export function loadEnv(
  source: Record<string, string | undefined> = process.env,
): Env {
  const result = EnvSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join(".") || "env"}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment: ${problems}`);
  }
  return result.data;
}
