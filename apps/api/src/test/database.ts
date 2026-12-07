import { PostgreSqlContainer } from "@testcontainers/postgresql";
import { Pool } from "pg";
import { runMigrations } from "../db/migrations.ts";

/** Starts a throwaway Postgres with all migrations applied. Call `stop()` in `afterAll`. */
export async function startTestDatabase() {
  // Same image as docker-compose.yml, so tests run on the Postgres version we develop on.
  const container = await new PostgreSqlContainer("postgres:18-alpine").start();
  const db = new Pool({ connectionString: container.getConnectionUri() });

  const client = await db.connect();
  try {
    await runMigrations(client);
  } finally {
    client.release();
  }

  return {
    db,
    async stop() {
      await db.end();
      await container.stop();
    },
  };
}
