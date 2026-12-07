import Fastify, { type FastifyServerOptions } from "fastify";
import type { Pool } from "pg";
import { healthRoutes } from "./health/health.route.ts";
import { authRoutes } from "./auth/auth.route.ts";
import cookie from "@fastify/cookie";

export type AppOptions = FastifyServerOptions & {
  db: Pool;
};

export function buildApp({ db, ...fastifyOptions }: AppOptions) {
  const app = Fastify(fastifyOptions);
  app.register(cookie);
  app.register(authRoutes, { db });
  app.register(healthRoutes);

  return app;
}
