import { Hono } from "hono";
import postgres from "postgres";
import { expect, it } from "vitest";
import { z } from "zod";
import { createDatabase } from "../src/server/database.js";
import { hashPassword } from "../src/server/features/auth/password.js";
import { managementProxy } from "../src/server/features/model-management.js";
import { migrateTestDatabase } from "./migrate-test-database";

const enabled = process.env.ALLOW_LOCAL_ADMIN_INTEGRATION === "true";
it.skipIf(!enabled)(
  "isolates admin identities and persists/revokes Casbin menu/button permissions",
  async () => {
    const configured = process.env.DATABASE_URL;
    if (!configured) throw new Error("EXPLICIT_LOCAL_DATABASE_REQUIRED");
    const base = new URL(configured);
    if (!["localhost", "127.0.0.1"].includes(base.hostname))
      throw new Error("LOCAL_DATABASE_REQUIRED");
    const name = `admin_test_${crypto.randomUUID().replaceAll("-", "")}`;
    const root = postgres(base.href, { max: 1, onnotice: () => {} });
    let db: ReturnType<typeof createDatabase> | undefined;
    let sql: postgres.Sql | undefined;
    try {
      await root.unsafe(`create database "${name}"`);
      base.pathname = `/${name}`;
      migrateTestDatabase(base.href);
      sql = postgres(base.href, { max: 1, onnotice: () => {} });
      db = createDatabase(base.href);
      const [superUser] =
        await sql`insert into admin_users(account,password_hash,is_super_admin) values ('admin',${await hashPassword("admin")},1) returning id`;
      const app = new Hono().route(
        "/api",
        managementProxy({
          identity: db.identity,
          menus: db.menus,
          models: db.models,
          modelSecret: Buffer.alloc(32, 3).toString("base64"),
          webOrigin: "http://localhost:8082",
          secure: false,
        }),
      );
      const call = (path: string, cookie = "", body?: unknown) =>
        app.request(`/api/${path}`, {
          method: body === undefined ? "GET" : "POST",
          headers: {
            Origin: "http://localhost:8082",
            Cookie: cookie,
            "Content-Type": "application/json",
          },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
      const signIn = async (account: string, password: string) => {
        const r = await call("admin-auth/login", "", { account, password });
        expect(r.status).toBe(200);
        expect(r.headers.get("set-cookie")).toContain("HttpOnly");
        return r.headers.get("set-cookie")?.split(";")[0] ?? "";
      };
      expect(
        (
          await call("admin-auth/login", "", {
            account: "17521204070",
            password: "admin",
          })
        ).status,
      ).toBe(401);
      const cookie = await signIn("admin", "admin");
      const session = await call("admin-auth/session", cookie);
      expect(await session.json()).not.toHaveProperty("password_hash");
      // 验证菜单配置保存后不改变服务器管理的权限。
      const menuList = await call("access/menus", cookie);
      expect(menuList.status).toBe(200);
      const initialMenus = z
        .object({
          data: z.object({
            entries: z.array(z.object({ id: z.string(), page_id: z.string().nullable() })),
          }),
        })
        .parse(await menuList.json());
      const coreMenu = initialMenus.data.entries.find((entry) => entry.page_id === "menus");
      expect(coreMenu).toBeDefined();
      expect((await call(`access/menus/${coreMenu?.id}/delete`, cookie, {})).status).toBe(409);
      const createdMenu = await call("access/menus", cookie, {
        title: "集成测试目录",
        type: "directory",
        parentId: null,
        pageId: null,
        permission: "",
        icon: "folder",
        sortOrder: 90,
        visible: true,
      });
      expect(createdMenu.status).toBe(200);
      const createdMenuId = z
        .object({ data: z.object({ id: z.string() }) })
        .parse(await createdMenu.json()).data.id;
      expect((await call("access/menus", cookie)).status).toBe(200);
      expect((await db.menus.list()).some((entry) => entry.id === createdMenuId)).toBe(true);
      expect((await call(`access/menus/${createdMenuId}/delete`, cookie, {})).status).toBe(200);
      const role = await call("access/roles", cookie, {
        name: "只读模型",
        description: "fixture",
        permissions: ["model-services"],
      });
      expect(role.status).toBe(200);
      const roleId = z.object({ data: z.object({ id: z.string() }) }).parse(await role.json())
        .data.id;
      const user = await call("access/users", cookie, {
        account: "reader",
        password: "reader-fixture",
        enabled: true,
        roleIds: [roleId],
      });
      expect(user.status).toBe(200);
      const readerId = z.object({ data: z.object({ id: z.string() }) }).parse(await user.json())
        .data.id;
      const reader = await signIn("reader", "reader-fixture");
      expect((await call("model-management/", reader)).status).toBe(200);
      expect((await call("model-management/providers", reader, {})).status).toBe(403);
      expect((await call("access/roles", reader)).status).toBe(403);
      expect((await call("access/menus", reader)).status).toBe(403);
      expect((await call("access/menus", reader, {})).status).toBe(403);
      const readerNav = await call("admin-auth/navigation", reader);
      expect(readerNav.status).toBe(200);
      expect(await readerNav.text()).not.toContain('"page_id":"menus"');
      const provider = await call("model-management/providers", cookie, {
        name: "fixture",
        origin: "https://provider.example.com",
        adapter: "fluxport-images",
        apiKey: "private-fixture-key",
        enabled: false,
      });
      expect(provider.status).toBe(200);
      const list = await call("model-management/", cookie);
      expect(await list.text()).not.toContain("private-fixture-key");
      const [audit] =
        await sql`select administrator_id,actor_id from model_audit_events where action='provider.save'`;
      expect(audit?.administrator_id).toBe(superUser?.id);
      expect(audit?.actor_id).toBeNull();
      await call(`access/roles/${roleId}`, cookie, {
        name: "只读模型",
        description: "revoked",
        permissions: [],
      });
      expect((await call("model-management/", reader)).status).toBe(403);
      expect((await call(`access/roles/${roleId}/delete`, cookie, {})).status).toBe(409);
      expect((await call(`access/users/${superUser?.id}/delete`, cookie, {})).status).toBe(409);
      await call(`access/users/${readerId}/delete`, cookie, {});
      expect((await call("admin-auth/session", reader)).status).toBe(401);
      const statusRole = await call("access/roles", cookie, {
        name: "状态操作员",
        description: "fixture",
        permissions: ["users", "users:status"],
      });
      const statusRoleId = z
        .object({ data: z.object({ id: z.string() }) })
        .parse(await statusRole.json()).data.id;
      await call("access/users", cookie, {
        account: "operator",
        password: "operator-fixture",
        enabled: true,
        roleIds: [statusRoleId],
      });
      const operator = await signIn("operator", "operator-fixture");
      expect(
        (
          await call(`access/users/${readerId}/status`, operator, {
            enabled: true,
          })
        ).status,
      ).toBe(200);
      expect(
        (
          await call(`access/users/${readerId}`, operator, {
            account: "reader",
            enabled: true,
            roleIds: [],
          })
        ).status,
      ).toBe(403);
      expect(
        (
          await call(`access/users/${superUser?.id}/status`, operator, {
            enabled: false,
          })
        ).status,
      ).toBe(409);
      await call("admin-auth/logout", cookie, {});
      expect((await call("admin-auth/session", cookie)).status).toBe(401);
      const business = await sql`select count(*)::int as count from users`;
      expect(business[0]?.count).toBe(0);
    } finally {
      await db?.close();
      await sql?.end();
      await root.unsafe(`drop database if exists "${name}" with (force)`);
      await root.end();
    }
  },
  120000,
);
