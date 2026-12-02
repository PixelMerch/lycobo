import type { ExportedHandler } from "@cloudflare/workers-types";
import { createApp } from "./app";
import { createDatabase } from "./database";
import { cloudflareModelLogoStorage, serveModelLogo } from "./features/cloudflare-model-logos";
import { logoPrefix } from "./features/logo-contract";

/** 提供独立后台的静态应用、管理 API 和公共模型 Logo。 */
export default {
  async fetch(request, env, ctx) {
    const { pathname } = new URL(request.url);
    try {
      if (pathname.startsWith(logoPrefix))
        return await serveModelLogo(request, env.MODEL_LOGOS, pathname);
      if (pathname === "/api" || pathname.startsWith("/api/"))
        return await serveAdminApi(request, env, (work) => ctx.waitUntil(work));
      return await env.ASSETS.fetch(request);
    } catch {
      console.error("ADMIN_REQUEST_FAILED");
      return Response.json(
        {
          request_id: crypto.randomUUID(),
          code: 503,
          message: "服务暂时不可用",
          data: null,
          error: { code: "ADMIN_UNAVAILABLE" },
        },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }
  },
} satisfies ExportedHandler<AdminEnv>;

async function serveAdminApi(
  request: Request,
  env: AdminEnv,
  background: (work: Promise<void>) => void,
) {
  if (new URL(request.url).pathname === "/api/health")
    return createApp({ runtime: "workers" }).fetch(request);
  const db = createDatabase(env.HYPERDRIVE.connectionString, true);
  try {
    const app = createApp({
      runtime: "workers",
      checkDatabase: db.check,
      management: {
        identity: db.identity,
        menus: db.menus,
        models: db.models,
        webOrigin: env.ADMIN_PUBLIC_WEB_URL,
        modelSecret: env.MODEL_CREDENTIAL_SECRET,
        logoStorage: cloudflareModelLogoStorage(env),
        secure: true,
      },
    });
    return await app.fetch(request);
  } finally {
    background(db.close().catch(() => console.error("ADMIN_DATABASE_CLOSE_FAILED")));
  }
}
