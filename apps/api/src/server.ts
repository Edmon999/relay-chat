import { Pool } from "pg";
import { buildApp } from "./app.ts";
import { config } from "./config.ts";

const db = new Pool({ connectionString: config.DATABASE_URL });
const app = buildApp({ db, logger: true });

try {
  await app.listen({ port: config.PORT, host: config.HOST });
} catch (err) {
  app.log.error(err);
  await db.end();
  process.exit(1);
}
