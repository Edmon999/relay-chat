import type { FastifyInstance } from "fastify";
import type { Pool } from "pg";
import { Credentials, LoginRequest } from "@super/shared";
import { registerUser, verifyCredentials } from "./auth.service.ts";
import { createSession, SESSION_TTL_SECONDS } from "./session.ts";

export function authRoutes(app: FastifyInstance, options: { db: Pool }) {
  app.post("/auth/register", async (request, reply) => {
    const parsed = Credentials.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_body", issues: parsed.error.issues });
    }

    const user = await registerUser(options.db, parsed.data);
    if (!user) {
      return reply.code(409).send({ error: "username_taken" });
    }

    return reply.code(201).send(user);
  });

  app.post("/auth/login", async (request, reply) => {
    const parsed = LoginRequest.safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "invalid_body", issues: parsed.error.issues });
    }

    const user = await verifyCredentials(options.db, parsed.data);
    if (!user) {
      return reply.code(401).send({ error: "invalid_credentials" });
    }
    const token = await createSession(options.db, user.id);
    reply.setCookie("session", token, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_TTL_SECONDS,
    });
    return user;
  });
}
