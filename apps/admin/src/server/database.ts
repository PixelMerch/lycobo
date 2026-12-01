import postgres from "postgres";
import { adminMenus } from "./features/auth/menu-repository.js";
import { adminIdentity } from "./features/auth/repository.js";
import { modelConfiguration } from "./features/model-repository.js";

/** 打开本地或 Worker 请求范围内的管理员数据库连接。 */
export function createDatabase(connectionString: string, workers = false) {
  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error("Invalid DATABASE_URL");
  }
  if (!["postgres:", "postgresql:"].includes(url.protocol))
    throw new Error("DATABASE_URL must use PostgreSQL");
  const sql = postgres(connectionString, {
    max: workers ? 2 : 5,
    connect_timeout: 5,
    idle_timeout: 20,
    fetch_types: !workers,
    ...(workers
      ? {}
      : { connection: { application_name: "lycobo-admin", statement_timeout: 5000 } }),
    onnotice: () => undefined,
  });
  return {
    identity: adminIdentity(sql),
    menus: adminMenus(sql),
    models: modelConfiguration(sql),
    async check() {
      await sql`select 1 from admin_users limit 1`;
    },
    async close() {
      await sql.end({ timeout: 5 });
    },
  };
}
