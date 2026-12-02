import { execFileSync } from "node:child_process";
import { fileURLToPath, URL } from "node:url";

/** 仅为隔离后台测试库执行主仓的完整迁移链。 */
export function migrateTestDatabase(databaseUrl: string) {
  const root = fileURLToPath(new URL("../../../packages/db/", import.meta.url));
  execFileSync(process.execPath, [`${root}node_modules/drizzle-kit/bin.cjs`, "migrate"], {
    cwd: root,
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: "pipe",
    timeout: 60_000,
  });
}
