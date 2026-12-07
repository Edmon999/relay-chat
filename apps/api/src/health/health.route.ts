import type { FastifyInstance } from "fastify";
import type { HealthResponse } from "@super/shared";

export function healthRoutes(app: FastifyInstance) {
  app.get("/health", async (): Promise<HealthResponse> => {
    return { status: "ok", timestamp: new Date().toISOString() };
  });
}
