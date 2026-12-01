import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { z } from "zod";
import { menuInputSchema, menuTargets } from "./auth/menu-catalog.js";
import type { AdminMenus } from "./auth/menu-repository.js";
import { hashPassword } from "./auth/password.js";
import { permissionModules } from "./auth/permissions.js";
import type { AdminIdentity } from "./auth/repository.js";
import { type ModelLogoStorage, maxLogoBytes } from "./logo-contract.js";
import { managementError } from "./management-errors";
import type { modelConfiguration } from "./model-repository.js";
import {
  catalogInputSchema,
  channelInputSchema,
  modelRouteInputSchema,
  providerInputSchema,
} from "./model-schemas.js";
import { providerKeyPreview, sealProviderKey } from "./provider-secrets.js";
import { testModelProvider } from "./test-model-provider";

const cookie = "lycobo_admin_session";
const userInput = z.strictObject({
  account: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_.-]{3,64}$/),
  password: z.string().min(1).max(256).optional(),
  enabled: z.boolean(),
  roleIds: z.array(z.uuid()).max(30),
});
const roleInput = z.strictObject({
  name: z.string().trim().min(1).max(80),
  description: z.string().max(300),
  permissions: z.array(z.string()).max(100),
});
type Principal = NonNullable<Awaited<ReturnType<AdminIdentity["authenticate"]>>>;

export type ManagementConfig = {
  webOrigin: string;
  secure: boolean;
  modelSecret?: string | undefined;
  logoStorage?: ModelLogoStorage | undefined;
  identity?: AdminIdentity | undefined;
  menus?: AdminMenus | undefined;
  models?: ReturnType<typeof modelConfiguration> | undefined;
};
type AdminApp = Hono<{ Variables: { administrator: Principal } }>;
const can = (principal: Principal, key: string) => principal.permissions.includes(key);
const fail = (message: string, status: 400 | 401 | 403 | 409 | 503) =>
  Response.json(
    {
      request_id: crypto.randomUUID(),
      code: status,
      message,
      data: {},
      error: { code: status === 403 ? "ADMIN_FORBIDDEN" : "ADMIN_ACCESS_ERROR" },
    },
    { status },
  );
const ok = (data: unknown, message = "成功") =>
  Response.json({ request_id: crypto.randomUUID(), code: 0, message, data, error: {} });

function modelPermission(path: string, method: string) {
  if (method === "GET") return "model-services";
  if (path.endsWith("/test")) return "model-services:test";
  const resource = path.split("/")[3];
  const groups: Record<string, string> = {
    providers: "provider",
    keys: "key",
    catalog: "catalog",
    channels: "channel",
  };
  const group = groups[resource ?? ""] ?? "route";
  return `model-services:${group}.${path.endsWith("/delete") ? "delete" : "save"}`;
}

function accessPermission(path: string, method: string) {
  const [, , , group] = path.split("/");
  const resource = group === "users" || group === "menus" ? group : "permissions";
  if (method === "GET") return resource;
  if (path.endsWith("/status")) return `${resource}:status`;
  if (path.endsWith("/delete")) return `${resource}:delete`;
  if (/\/[0-9a-f-]{36}$/.test(path)) return `${resource}:edit`;
  return `${resource}:create`;
}

/** 装配独立管理员会话、角色权限及模型配置接口。 */
export function managementProxy(config: ManagementConfig, request: typeof fetch = fetch) {
  const app: AdminApp = new Hono();
  registerAdminSession(app, config);
  registerModelRoutes(app, config, request);
  registerAccessRoutes(app, config);
  registerManagementErrors(app);
  return app;
}

function registerAdminSession(app: AdminApp, config: ManagementConfig) {
  app.use("*", async (c, next) => {
    if (c.req.path.endsWith("/model-management/catalog/logo")) return next();
    return bodyLimit({
      maxSize: 16384,
      onError: () => fail("请求内容过大", 400),
    })(c, next);
  });
  app.use("*", async (c, next) => {
    if (!["GET", "HEAD"].includes(c.req.method) && c.req.header("Origin") !== config.webOrigin)
      return fail("请求来源不受信任", 403);
    await next();
    c.header("Cache-Control", "no-store");
  });
  app.post("/admin-auth/login", async (c) => {
    if (!config.identity) return fail("登录服务尚未配置", 503);
    const input = z
      .strictObject({
        account: userInput.shape.account,
        password: z.string().min(1).max(256),
      })
      .parse(await c.req.json());
    const token = await config.identity.login(input.account, input.password);
    if (!token) return fail("账号或密码错误，或登录暂时受限", 401);
    c.res = ok({ authenticated: true }, "登录成功");
    setCookie(c, cookie, token, {
      httpOnly: true,
      secure: config.secure,
      sameSite: "Strict",
      path: "/api",
      maxAge: 14400,
    });
    return c.res;
  });
  app.post("/admin-auth/logout", async (c) => {
    await config.identity?.logout(getCookie(c, cookie));
    c.res = ok({}, "已退出");
    deleteCookie(c, cookie, { path: "/api" });
    return c.res;
  });
  app.use("*", async (c, next) => {
    const principal = await config.identity?.authenticate(getCookie(c, cookie));
    if (!principal) return fail("请先登录管理后台", 401);
    c.set("administrator", principal);
    await next();
  });
  app.get("/admin-auth/session", (c) => ok(c.get("administrator")));
  app.get("/admin-auth/navigation", async (c) => {
    if (!config.menus) return fail("菜单服务尚未配置", 503);
    const allowed = c.get("administrator").permissions;
    const rows = await config.menus.list();
    const visible = rows.filter(
      (row) => row.visible && row.type === "menu" && allowed.includes(row.permission),
    );
    const ids = new Set(visible.map((row) => row.id));
    for (const row of visible) {
      let parent = rows.find((entry) => entry.id === row.parent_id);
      while (parent) {
        if (!parent.visible) break;
        ids.add(parent.id);
        parent = rows.find((entry) => entry.id === parent?.parent_id);
      }
    }
    return ok({
      entries: rows.filter((row) => ids.has(row.id)),
      targets: menuTargets,
    });
  });
}

function registerModelRoutes(app: AdminApp, config: ManagementConfig, request: typeof fetch) {
  app.use("/model-management/*", async (c, next) => {
    const path = c.req.path;
    const key = modelPermission(path, c.req.method);
    if (!can(c.get("administrator"), key)) return fail("没有此操作的权限", 403);
    if (!config.models) return fail("配置服务尚未配置", 503);
    await next();
  });
  app.get("/model-management/", async () =>
    ok({
      ...(await config.models?.list((ciphertext) =>
        providerKeyPreview(ciphertext, config.modelSecret),
      )),
      encryptionReady: !!config.modelSecret,
    }),
  );
  for (const path of ["/model-management/providers", "/model-management/providers/:id"])
    app.post(path, async (c) => {
      if (!config.modelSecret) return fail("服务端密钥加密尚未配置", 503);
      const input = providerInputSchema.parse(await c.req.json());
      const id = c.req.param("id");
      if (id) z.uuid().parse(id);
      return ok(
        await config.models?.saveProvider(
          c.get("administrator").id,
          id,
          input,
          input.apiKey ? await sealProviderKey(input.apiKey, config.modelSecret) : undefined,
        ),
      );
    });
  for (const path of ["/model-management/channels", "/model-management/channels/:id"])
    app.post(path, async (c) => {
      const id = c.req.param("id");
      if (id) z.uuid().parse(id);
      return ok(
        await config.models?.saveChannel(
          c.get("administrator").id,
          id,
          channelInputSchema.parse(await c.req.json()),
        ),
      );
    });
  app.post("/model-management/routes", async (c) =>
    ok(
      await config.models?.saveRoute(
        c.get("administrator").id,
        modelRouteInputSchema.parse(await c.req.json()),
      ),
    ),
  );
  registerCatalogRoutes(app, config);
  registerModelProviderActions(app, config, request);
}

function registerCatalogRoutes(app: AdminApp, config: ManagementConfig) {
  app.post(
    "/model-management/catalog/logo",
    bodyLimit({
      maxSize: maxLogoBytes + 65536,
      onError: () => fail("Logo 不能超过 2MB", 400),
    }),
    async (c) => {
      if (!config.logoStorage) return fail("Logo 存储尚未配置", 503);
      const body = await c.req.parseBody();
      const file = body.file;
      if (!(file instanceof File)) return fail("请选择 Logo 图片", 400);
      return ok({ url: await config.logoStorage.upload(file) });
    },
  );
  app.post("/model-management/catalog/reorder", async (c) =>
    ok(await config.models?.reorderCatalog(c.get("administrator").id, await c.req.json())),
  );
  for (const path of ["/model-management/catalog", "/model-management/catalog/:id"]) {
    app.post(path, async (c) => {
      const id = c.req.param("id");
      if (id) z.uuid().parse(id);
      const input = catalogInputSchema.parse(await c.req.json());
      if (
        (input.providerId || input.providerModels || input.upstreamModel) &&
        !can(c.get("administrator"), "model-services:channel.save")
      )
        return fail("绑定中转站需要保存模型渠道权限", 403);
      return ok(
        await config.models?.saveCatalog(
          c.get("administrator").id,
          id,
          input,
          config.logoStorage?.accepts,
        ),
      );
    });
  }
}

function registerModelProviderActions(
  app: AdminApp,
  config: ManagementConfig,
  request: typeof fetch,
) {
  for (const kind of ["providers", "catalog", "channels"] as const)
    app.post(`/model-management/${kind}/:id/delete`, async (c) =>
      ok(
        await config.models?.remove(
          c.get("administrator").id,
          kind,
          z.uuid().parse(c.req.param("id")),
        ),
      ),
    );
  app.post("/model-management/routes/delete", async (c) => {
    const input = modelRouteInputSchema.omit({ channelId: true }).parse(await c.req.json());
    return ok(await config.models?.removeRoute(c.get("administrator").id, input.tool, input.model));
  });
  app.post("/model-management/providers/:id/test", async (c) => {
    const provider = await config.models?.provider(z.uuid().parse(c.req.param("id")));
    if (!provider || !config.modelSecret) return fail("中转站或加密配置不可用", 409);
    return ok(await testModelProvider(provider, config.modelSecret, request));
  });
}

function registerAccessRoutes(app: AdminApp, config: ManagementConfig) {
  app.use("/access/*", async (c, next) => {
    const p = c.req.path;
    const permission = accessPermission(p, c.req.method);
    if (!can(c.get("administrator"), permission)) return fail("没有此操作的权限", 403);
    await next();
  });
  app.get("/access/menus", async () => {
    if (!config.menus) return fail("菜单服务尚未配置", 503);
    return ok({
      entries: await config.menus.list(),
      targets: menuTargets,
      modules: permissionModules,
    });
  });
  for (const path of ["/access/menus", "/access/menus/:id"])
    app.post(path, async (c) => {
      if (!config.menus) return fail("菜单服务尚未配置", 503);
      const id = c.req.param("id");
      if (id) z.uuid().parse(id);
      return ok(
        await config.menus.save(
          c.get("administrator").id,
          id,
          menuInputSchema.parse(await c.req.json()),
        ),
      );
    });
  app.post("/access/menus/:id/delete", async (c) => {
    if (!config.menus) return fail("菜单服务尚未配置", 503);
    return ok(
      await config.menus.remove(c.get("administrator").id, z.uuid().parse(c.req.param("id"))),
    );
  });
  app.get("/access/users", async () =>
    ok({
      users: await config.identity?.users(),
      roles: await config.identity?.roles(),
    }),
  );
  app.get("/access/roles", async () =>
    ok({ roles: await config.identity?.roles(), modules: permissionModules }),
  );
  for (const path of ["/access/users", "/access/users/:id"])
    app.post(path, async (c) => {
      const input = userInput.parse(await c.req.json());
      const id = c.req.param("id");
      if (id) z.uuid().parse(id);
      if (id && !can(c.get("administrator"), "users:status")) {
        const previous = (await config.identity?.users())?.find((u) => u.id === id);
        if (!previous || input.enabled !== (previous.disabled_at === null))
          return fail("没有启停管理员的权限", 403);
      }
      const { password, ...rest } = input;
      return ok(
        await config.identity?.saveUser(c.get("administrator").id, id, {
          ...rest,
          ...(password ? { passwordHash: await hashPassword(password) } : {}),
        }),
      );
    });
  app.post("/access/users/:id/status", async (c) =>
    ok(
      await config.identity?.setEnabled(
        c.get("administrator").id,
        z.uuid().parse(c.req.param("id")),
        z.strictObject({ enabled: z.boolean() }).parse(await c.req.json()).enabled,
      ),
    ),
  );
  app.post("/access/users/:id/delete", async (c) =>
    ok(
      await config.identity?.deleteUser(
        c.get("administrator").id,
        z.uuid().parse(c.req.param("id")),
      ),
    ),
  );
  for (const path of ["/access/roles", "/access/roles/:id"])
    app.post(path, async (c) => {
      const id = c.req.param("id");
      if (id) z.uuid().parse(id);
      return ok(
        await config.identity?.saveRole(
          c.get("administrator").id,
          id,
          roleInput.parse(await c.req.json()),
        ),
      );
    });
  app.post("/access/roles/:id/delete", async (c) =>
    ok(
      await config.identity?.deleteRole(
        c.get("administrator").id,
        z.uuid().parse(c.req.param("id")),
      ),
    ),
  );
}

function registerManagementErrors(app: AdminApp) {
  app.onError((error) => {
    const { message, status } = managementError(error);
    return fail(message, status);
  });
}
