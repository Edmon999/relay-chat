import { UserResponse } from "@super/shared";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../app.ts";
import { hashToken } from "./session.ts";
import { startTestDatabase } from "../test/database.ts";

let database: Awaited<ReturnType<typeof startTestDatabase>>;
let app: ReturnType<typeof buildApp>;

beforeAll(async () => {
  database = await startTestDatabase();
  app = buildApp({ db: database.db });
}, 60_000);

afterAll(async () => {
  await app?.close();
  await database?.stop();
});

function register(body: Record<string, unknown>) {
  return app.inject({ method: "POST", url: "/auth/register", payload: body });
}

function login(body: Record<string, unknown>) {
  return app.inject({ method: "POST", url: "/auth/login", payload: body });
}

describe("POST /auth/register", () => {
  it("creates the user and stores an argon2id hash, never the password", async () => {
    const response = await register({ username: "alice", password: "correct-horse-battery" });

    expect(response.statusCode).toBe(201);
    const user = UserResponse.parse(response.json());
    expect(user.username).toBe("alice");
    expect(response.body).not.toContain("password");

    const { rows } = await database.db.query<{ password_hash: string }>(
      "SELECT password_hash FROM users WHERE id = $1",
      [user.id],
    );
    expect(rows[0]?.password_hash).toMatch(/^\$argon2id\$/);
  });

  it("returns 409 for a username that differs only in case", async () => {
    await register({ username: "bob_1", password: "correct-horse-battery" });

    const response = await register({ username: "BOB_1", password: "another-long-password" });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toEqual({ error: "username_taken" });
  });

  it.each([
    ["a password shorter than 12 characters", { username: "carol", password: "short" }],
    ["a username with spaces", { username: "carol smith", password: "correct-horse-battery" }],
    ["a missing password", { username: "carol" }],
  ])("returns 400 for %s", async (_case, body) => {
    const response = await register(body);

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ error: "invalid_body" });
  });
});

describe("POST /auth/login", () => {
  const password = "correct-horse-battery";

  beforeAll(async () => {
    await register({ username: "dave", password });
  });

  it("returns the user and sets a secure session cookie", async () => {
    const response = await login({ username: "dave", password });

    expect(response.statusCode).toBe(200);
    expect(UserResponse.parse(response.json()).username).toBe("dave");

    const cookie = response.cookies.find((c) => c.name === "session");
    expect(cookie).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "Lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  });

  it("stores only the hash of the session token", async () => {
    const response = await login({ username: "dave", password });
    const token = response.cookies.find((c) => c.name === "session")?.value ?? "";

    const byToken = await database.db.query("SELECT 1 FROM sessions WHERE token_hash = $1", [
      token,
    ]);
    const byHash = await database.db.query("SELECT 1 FROM sessions WHERE token_hash = $1", [
      hashToken(token),
    ]);
    expect(byToken.rowCount).toBe(0);
    expect(byHash.rowCount).toBe(1);
  });

  it("ignores the case of the username", async () => {
    const response = await login({ username: "DAVE", password });

    expect(response.statusCode).toBe(200);
  });

  it("gives the same 401 for a wrong password and an unknown user, with no cookie", async () => {
    const wrongPassword = await login({ username: "dave", password: "not-the-password" });
    const unknownUser = await login({ username: "nobody_here", password });

    for (const response of [wrongPassword, unknownUser]) {
      expect(response.statusCode).toBe(401);
      expect(response.json()).toEqual({ error: "invalid_credentials" });
      expect(response.cookies).toHaveLength(0);
    }
  });
});
