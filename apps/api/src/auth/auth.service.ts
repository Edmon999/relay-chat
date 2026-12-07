import { hash, verify } from "@node-rs/argon2";
import { DatabaseError, type Pool } from "pg";
import type { Credentials, LoginRequest, UserResponse } from "@super/shared";

// Hashed once at startup. Login checks unknown usernames against it (see verifyCredentials).
const DUMMY_HASH = await hash("timing-equaliser-not-a-real-password");

export async function registerUser(
  db: Pool,
  input: Credentials,
): Promise<UserResponse | undefined> {
  const passwordHash = await hash(input.password);

  try {
    const { rows } = await db.query<UserResponse>(
      "INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id, username",
      [input.username, passwordHash],
    );
    return rows[0];
  } catch (err) {
    if (err instanceof DatabaseError && err.constraint === "users_username_lower_key") {
      return undefined;
    }
    throw err;
  }
}

export async function verifyCredentials(
  db: Pool,
  input: LoginRequest,
): Promise<UserResponse | undefined> {
  const { rows } = await db.query<{ id: string; username: string; password_hash: string }>(
    "SELECT id, username, password_hash FROM users WHERE lower(username) = lower($1)",
    [input.username],
  );
  const user = rows[0];

  if (!user) {
    // Same ~50 ms of work as a real check, so response time doesn't reveal which usernames exist.
    await verify(DUMMY_HASH, input.password);
    return undefined;
  }

  const passwordMatches = await verify(user.password_hash, input.password);
  if (!passwordMatches) {
    return undefined;
  }

  return { id: user.id, username: user.username };
}
