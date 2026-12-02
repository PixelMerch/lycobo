import { describe, expect, it, vi } from "vitest";
import worker from "./cloudflare";

function bindings() {
  return {
    ASSETS: { fetch: vi.fn(async (_request: Request) => new Response("site")) },
    WORKSPACE: {
      fetch: vi.fn(async (_request: Request) => new Response("workspace", { status: 202 })),
    },
  };
}

describe("public site routing", () => {
  it.each([
    "/dashboard/commerce/smart-variation?task=old-task",
    "/zh-CN/dashboard/commerce/smart-variation?task=old-task&view=detail",
    "/en/login?returnTo=%2Fen%2Fdashboard",
    "/en/workspace",
    "/zh-CN/checkout/buy?pack=starter",
    "/en/inspiration",
    "/en/docs",
  ])("keeps the original path and query on %s", async (path) => {
    const response = await worker.fetch(new Request(`https://lycobo.com${path}`), bindings());
    expect(response.status).toBe(307);
    expect(response.headers.get("Location")).toBe(`https://app.lycobo.com${path}`);
  });

  it("passes MCP requests and responses through the existing Worker", async () => {
    const env = bindings();
    const request = new Request("https://lycobo.com/api/v1/enterprise/image-api/mcp", {
      method: "POST",
      headers: { Authorization: "Bearer fixture-key", "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    });
    const response = await worker.fetch(request, env);
    expect(env.WORKSPACE.fetch).toHaveBeenCalledExactlyOnceWith(request);
    expect(env.ASSETS.fetch).not.toHaveBeenCalled();
    expect(response.status).toBe(202);
    expect(await response.text()).toBe("workspace");
  });

  it.each([
    "/api/v1/auth/oauth/callback?code=fixture",
    "/en/checkout/return?flow=fixture",
    "/integrations/doubao/lycobo-image.zip",
    "/assets/index-fixture.js",
    "/brand/lycobo-landing.svg",
  ])("keeps %s on the original host", async (path) => {
    const env = bindings();
    const request = new Request(`https://lycobo.com${path}`);
    await worker.fetch(request, env);
    expect(env.WORKSPACE.fetch).toHaveBeenCalledExactlyOnceWith(request);
  });

  it.each(["/", "/en", "/zh-CN", "/en/privacy", "/en/terms", "/robots.txt", "/sitemap.xml"])(
    "reads %s from the public site",
    async (path) => {
      const env = bindings();
      const request = new Request(`https://lycobo.com${path}`);
      await worker.fetch(request, env);
      expect(env.ASSETS.fetch).toHaveBeenCalledExactlyOnceWith(request);
      expect(env.WORKSPACE.fetch).not.toHaveBeenCalled();
    },
  );
});
