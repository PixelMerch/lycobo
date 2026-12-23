import { createApp } from "../../apps/api/src/app";
import {
  RealtimeHub as ProductionHub,
  realtimeQueries,
} from "../../apps/api/src/features/realtime/object";

const userId = "11111111-1111-4111-8111-111111111111";
const organizationId = "22222222-2222-4222-8222-222222222222";
const sessionId = "33333333-3333-4333-8333-333333333333";
const newSessionId = "44444444-4444-4444-8444-444444444444";

/** 仅在隔离 workerd 的专用实例中测量生产 SQL 的实际读取行数。 */
export class RealtimeHub extends ProductionHub {
  measureStorage() {
    const sql = this.ctx.storage.sql;
    const empty = sql.exec(realtimeQueries.bounds).one();
    sql.exec(`WITH RECURSIVE ids(n) AS (
      VALUES (1) UNION ALL SELECT n+1 FROM ids WHERE n<30000
    ) INSERT INTO receipts SELECT 'receipt-' || n, n FROM ids`);
    sql.exec(
      "INSERT INTO revoked_sessions SELECT id, created_at FROM receipts WHERE created_at<=1000",
    );
    sql.exec(`INSERT INTO events(cursor,event_id,payload)
      SELECT created_at+50,id,'{}' FROM receipts WHERE created_at<=1000`);
    // 同样的时间边界强制走旧的全表扫描，和当前生产查询对照。
    const scan = sql.exec("DELETE FROM receipts NOT INDEXED WHERE created_at<?", 1);
    const cleanup = sql.exec(realtimeQueries.expireReceipts, 1);
    const oldRange = sql.exec("SELECT min(cursor) AS first,max(cursor) AS last FROM events");
    const oldBounds = oldRange.one();
    const range = sql.exec(realtimeQueries.bounds);
    const bounds = range.one();
    const receipts = sql.exec(realtimeQueries.expireReceipts, 3);
    const sessions = sql.exec(realtimeQueries.expireSessions, 3);
    return {
      empty,
      oldBounds,
      bounds,
      scan: scan.rowsRead,
      cleanup: cleanup.rowsRead,
      oldRange: oldRange.rowsRead,
      range: range.rowsRead,
      receipts: receipts.rowsRead,
      sessions: sessions.rowsRead,
      firstReceipt: sql.exec("SELECT min(created_at) AS t FROM receipts").one().t,
      firstSession: sql.exec("SELECT min(expires_at) AS t FROM revoked_sessions").one().t,
    };
  }
}

/** 本地测试入口只使用隔离 DO，模拟鉴权依赖，不读线上身份或资源。 */
export async function realtimeRuntime(request, env) {
  const url = new URL(request.url);
  if (url.pathname === "/fixture/realtime-storage") {
    const hub = env.REALTIME.getByName(crypto.randomUUID());
    return Response.json(await hub.measureStorage());
  }
  if (url.pathname === "/fixture/publish") {
    const input = await request.json();
    await env.REALTIME.getByName(input.channel ?? organizationId).publish(
      input.id,
      input.event,
      input.userId ?? null,
      input.sessions ?? [sessionId],
    );
    return Response.json({ ok: true });
  }
  const auth = {
    config: { origins: [url.origin] },
    authenticate: async (token) =>
      token === "fixture" || token === "new-fixture"
        ? {
            user: { organizationId, userId, role: "admin", account: "fixture" },
            sessionId: token === "fixture" ? sessionId : newSessionId,
            expiresAt: Math.floor(Date.now() / 1000) + 3600,
          }
        : null,
  };
  const app = createApp(undefined, undefined, auth, undefined, undefined, {
    auth,
    hubs: env.REALTIME,
    repository: { release: async () => null },
  });
  app.onError((error, c) => {
    console.error(error.message);
    return c.text(error.message, 500);
  });
  return app.fetch(request);
}
