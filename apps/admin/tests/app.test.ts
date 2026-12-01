import { describe, expect, it } from "vitest";
import { createApp } from "../src/server/app.js";

describe("API boundaries", () => {
  it("reports readiness only after the database probe succeeds", async () => {
    const response = await createApp({ checkDatabase: async () => {} }).request(
      "/api/health/ready",
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(await response.json()).toMatchObject({
      code: 0,
      data: { database: "connected" },
    });
  });

  it("does not claim readiness without database configuration", async () => {
    const response = await createApp().request("/api/health/ready");
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({
      code: 503,
      error: { code: "DATABASE_NOT_CONFIGURED" },
    });
  });

  it("sanitizes database failures without returning credentials", async () => {
    const response = await createApp({
      checkDatabase: async () => {
        throw new Error("postgres://private-secret@example.invalid");
      },
    }).request("/api/health/ready");
    expect(response.status).toBe(503);
    const body = await response.text();
    expect(body).toContain("DATABASE_UNAVAILABLE");
    expect(body).not.toContain("private-secret");
  });

  it("returns a health response with a request identifier", async () => {
    const response = await createApp().request("/api/health");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      request_id: expect.any(String),
      code: 0,
      error: null,
      data: { status: "ok", runtime: "node" },
    });
    expect(response.headers.get("x-request-id")).toBeTruthy();
  });

  it("returns JSON for unknown API routes instead of a frontend page", async () => {
    const response = await createApp().request("/api/unknown");
    expect(response.status).toBe(404);
    expect(response.headers.get("content-type")).toContain("application/json");
    expect(await response.json()).toMatchObject({
      code: 404,
      data: null,
      error: { code: "NOT_FOUND" },
    });
  });

  it("does not accept writes to the health endpoint", async () => {
    const response = await createApp().request("/api/health", {
      method: "POST",
    });
    expect(response.status).toBe(404);
  });
});
