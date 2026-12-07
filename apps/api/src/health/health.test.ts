import { describe, expect, it } from "vitest";
import { Pool } from "pg";
import { buildApp } from "../app.ts";
import { HealthResponse } from "@super/shared";

describe("GET health", () => {
  it("returns 200 with a valid body", async () => {
    // A Pool only connects on its first query, so /health needs no running database.
    const app = buildApp({ db: new Pool() });
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(200);
    const body = HealthResponse.parse(response.json());
    expect(body.status).toBe("ok");

    await app.close();
  });
});
