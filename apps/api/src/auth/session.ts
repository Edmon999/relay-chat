import { createHash, randomBytes } from "node:crypto";
import type { Pool } from "pg";

export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Creates a session for the user and returns the raw token. Only its hash is stored. */
export async function createSession(db: Pool, userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");

  await db.query(
    `INSERT INTO sessions (token_hash, user_id, expires_at)
     VALUES ($1, $2, now() + make_interval(secs => $3))`,
    [hashToken(token), userId, SESSION_TTL_SECONDS],
  );

  return token;
}
