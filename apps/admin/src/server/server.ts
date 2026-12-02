import { serve } from "@hono/node-server";
import { createApp } from "./app.js";
import { createDatabase } from "./database.js";
import { createModelLogoStorage } from "./features/model-logo-storage.js";

const port = Number(process.env.PORT ?? 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535");
}
const database = process.env.DATABASE_URL ? createDatabase(process.env.DATABASE_URL) : undefined;
const app = createApp({
  ...(database ? { checkDatabase: database.check } : {}),
  management: {
    identity: database?.identity,
    menus: database?.menus,
    models: database?.models,
    modelSecret: process.env.MODEL_CREDENTIAL_SECRET,
    logoStorage: createModelLogoStorage(process.env),
    webOrigin: process.env.ADMIN_PUBLIC_WEB_URL ?? "http://127.0.0.1:5174",
    secure: process.env.NODE_ENV === "production",
  },
});
const server = serve(
  { fetch: app.fetch, port, hostname: process.env.HOST ?? "127.0.0.1" },
  (info) => {
    console.info(`[admin] API 已启动，监听端口 ${info.port}`);
    console.info(`[admin] 前端：${process.env.ADMIN_PUBLIC_WEB_URL ?? "http://127.0.0.1:5174"}`);
    console.info(
      `[admin] 后台：${process.env.ADMIN_PUBLIC_API_URL ?? `http://127.0.0.1:${info.port}`}`,
    );
    console.info(
      `[admin] 数据库：${database ? "已配置 PostgreSQL，连接状态见 /api/health/ready" : "未配置"}`,
    );
  },
);

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    const timeout = setTimeout(() => process.exit(1), 10_000);
    timeout.unref();
    server.close(async (error) => {
      try {
        await database?.close();
        clearTimeout(timeout);
        process.exit(error ? 1 : 0);
      } catch {
        console.error("[admin] DATABASE_CLOSE_FAILED");
        process.exit(1);
      }
    });
  });
}
