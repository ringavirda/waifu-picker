import { randomInt } from "node:crypto";
import { ConflictException } from "@nestjs/common";

const ID_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
const ID_ATTEMPTS = 5;

/** A random eight-character id of `a-z0-9`. */
export function newShortId(): string {
  let id = "";
  for (let i = 0; i < 8; i++) id += ID_ALPHABET[randomInt(ID_ALPHABET.length)];
  return id;
}

/** True when a Prisma error is a unique-constraint violation (P2002). */
export function isUniqueViolation(error: unknown): boolean {
  return (error as { code?: string }).code === "P2002";
}

/**
 * Runs `write` with fresh short ids until one is not taken.
 *
 * @param what the kind of record, named in the conflict message
 * @param write creates the record under the given id
 * @returns what `write` returned
 * @throws ConflictException after 5 ids were all taken
 * @throws whatever `write` throws other than a unique violation
 */
export async function withShortId<T>(
  what: string,
  write: (id: string) => Promise<T>,
): Promise<T> {
  for (let attempt = 0; attempt < ID_ATTEMPTS; attempt++) {
    try {
      return await write(newShortId());
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
    }
  }
  throw new ConflictException(`Could not allocate a ${what} id`);
}
