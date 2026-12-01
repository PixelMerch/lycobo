import { Hono } from "hono";
import { requestId } from "hono/request-id";
import { secureHeaders } from "hono/secure-headers";
import { managementProxy } from "./features/model-management.js";

/** 装配独立的管理 API 和服务探针。 */
export function createApp(
  dependencies: {
    runtime?: "node" | "workers";
    checkDatabase?: () => Promise<void>;
    management?: Parameters<typeof managementProxy>[0];
  } = {},
) {
  const app = new Hono();
  app.use("*", requestId());
  app.use("*", secureHeaders());
  app.get("/api/health", (c) =>
    c.json({
      request_id: c.get("requestId"),
      code: 0,
      message: "服务正常",
      data: { status: "ok", service: "lycobo-admin-api", runtime: dependencies.runtime ?? "node" },
      error: null,
    }),
  );
  app.get("/api/health/ready", async (c) => {
    c.header("Cache-Control", "no-store");
    if (!dependencies.checkDatabase) {
      return c.json(
        {
          request_id: c.get("requestId"),
          code: 503,
          message: "数据库尚未配置",
          data: null,
          error: { code: "DATABASE_NOT_CONFIGURED" },
        },
        503,
      );
    }
    try {
      await dependencies.checkDatabase();
      return c.json({
        request_id: c.get("requestId"),
        code: 0,
        message: "服务已就绪",
        data: { status: "ok", database: "connected" },
        error: null,
      });
    } catch {
      return c.json(
        {
          request_id: c.get("requestId"),
          code: 503,
          message: "数据库暂时不可用",
          data: null,
          error: { code: "DATABASE_UNAVAILABLE" },
        },
        503,
      );
    }
  });
  if (dependencies.management) app.route("/api", managementProxy(dependencies.management));
  app.notFound((c) =>
    c.json(
      {
        request_id: c.get("requestId"),
        code: 404,
        message: "接口不存在",
        data: null,
        error: { code: "NOT_FOUND" },
      },
      404,
    ),
  );
  app.onError((_error, c) =>
    c.json(
      {
        request_id: c.get("requestId"),
        code: 500,
        message: "服务暂时不可用",
        data: null,
        error: { code: "INTERNAL_ERROR" },
      },
      500,
    ),
  );
  return app;
}
