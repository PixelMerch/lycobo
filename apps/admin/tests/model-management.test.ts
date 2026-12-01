import { Hono } from "hono";
import { expect, it, vi } from "vitest";
import { permissionsFor } from "../src/server/features/auth/permissions.js";
import { managementProxy } from "../src/server/features/model-management.js";
import {
  channelInputSchema,
  imageChannelSettingsSchema,
} from "../src/server/features/model-schemas.js";

it("rejects missing sessions and untrusted writes without contacting business authentication", async () => {
  const request = vi.fn<typeof fetch>();
  const app = new Hono().route(
    "/api",
    managementProxy({ webOrigin: "http://localhost:8082", secure: false }, request),
  );
  expect((await app.request("/api/model-management/")).status).toBe(401);
  expect(
    (
      await app.request("/api/admin-auth/login", {
        method: "POST",
        headers: { Origin: "https://evil.example" },
        body: "{}",
      })
    ).status,
  ).toBe(403);
  expect(request).not.toHaveBeenCalled();
});
it("enforces Casbin menu and exact button permissions with deny-by-default", async () => {
  const id = crypto.randomUUID();
  const principal = { id, account: "reader", isSuperAdmin: false };
  expect(await permissionsFor(principal, [])).toEqual([]);
  const allowed = await permissionsFor(principal, [
    {
      id: crypto.randomUUID(),
      permissions: ["model-services", "model-services:test", "users:create"],
    },
  ]);
  expect(allowed).toEqual(["model-services", "model-services:test"]);
  expect(allowed).not.toContain("model-services:provider.save");
});

it("preserves channel protocol overrides and allows clearing back to provider inheritance", () => {
  const input = {
    name: "Gemini fixture",
    providerId: crypto.randomUUID(),
    model: "gemini-3.1-flash-image-preview",
    upstreamModel: "gemini-3.1-flash-image-preview",
    enabled: true,
  };
  expect(channelInputSchema.parse(input).adapter).toBeUndefined();
  expect(imageChannelSettingsSchema.parse({ ...input, adapter: "gemini-native" }).adapter).toBe(
    "gemini-native",
  );
  expect(imageChannelSettingsSchema.parse({ ...input, adapter: null }).adapter).toBeNull();
  expect(channelInputSchema.safeParse({ ...input, adapter: "unregistered-protocol" }).success).toBe(
    false,
  );
});
