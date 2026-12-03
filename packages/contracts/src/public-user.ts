import { z } from "zod";

/** The part of a user anyone may see. */
export const PublicUser = z.object({
  id: z.string(),
  name: z.string(),
  avatarUrl: z.string().nullable(),
});
export type PublicUser = z.infer<typeof PublicUser>;
