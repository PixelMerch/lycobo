import { newEnforcer, newModelFromString } from "casbin";
export const permissionModules = [
  {
    id: "menus",
    label: "菜单管理",
    actions: [
      { id: "create", label: "新增菜单" },
      { id: "edit", label: "编辑菜单" },
      { id: "delete", label: "删除菜单" },
    ],
  },
  {
    id: "overview",
    label: "管理首页",
    actions: [{ id: "export", label: "导出统计" }],
  },
  {
    id: "users",
    label: "用户管理",
    actions: [
      { id: "create", label: "新增管理员" },
      { id: "edit", label: "编辑管理员" },
      { id: "status", label: "启停管理员" },
      { id: "delete", label: "删除管理员" },
    ],
  },
  {
    id: "permissions",
    label: "角色管理",
    actions: [
      { id: "create", label: "新增角色" },
      { id: "edit", label: "配置角色" },
      { id: "delete", label: "删除角色" },
    ],
  },
  {
    id: "model-services",
    label: "模型服务",
    actions: [
      { id: "provider.save", label: "保存中转站" },
      { id: "provider.delete", label: "删除中转站" },
      { id: "catalog.save", label: "保存模型目录" },
      { id: "catalog.delete", label: "删除模型目录" },
      { id: "channel.save", label: "保存模型渠道" },
      { id: "channel.delete", label: "删除模型渠道" },
      { id: "route.save", label: "保存默认渠道" },
      { id: "route.delete", label: "删除默认渠道" },
      { id: "test", label: "检查连接" },
    ],
  },
  {
    id: "system",
    label: "系统状态",
    actions: [{ id: "refresh", label: "刷新状态" }],
  },
];
export const permissionKeys = permissionModules.flatMap((m) => [
  m.id,
  ...m.actions.map((a) => `${m.id}:${a.id}`),
]);
export type AdminPrincipal = {
  id: string;
  account: string;
  isSuperAdmin: boolean;
};
const model = `[request_definition]
r = sub, obj, act
[policy_definition]
p = sub, obj, act
[role_definition]
g = _, _
[policy_effect]
e = some(where (p.eft == allow))
[matchers]
m = g(r.sub, p.sub) && r.obj == p.obj && r.act == p.act`;
/** 汇总管理员角色并过滤没有页面权限的按钮权限。 */
export async function permissionsFor(
  principal: AdminPrincipal,
  roles: { id: string; permissions: string[] }[],
) {
  if (principal.isSuperAdmin) return permissionKeys;
  const e = await newEnforcer(newModelFromString(model));
  for (const role of roles) {
    await e.addGroupingPolicy(`admin:${principal.id}`, `role:${role.id}`);
    for (const permission of role.permissions) {
      const [resource, action = "view"] = permission.split(":");
      if (resource && permissionKeys.includes(permission))
        await e.addPolicy(`role:${role.id}`, resource, action);
    }
  }
  const allowed: string[] = [];
  for (const key of permissionKeys) {
    const [resource, action = "view"] = key.split(":");
    if (await e.enforce(`admin:${principal.id}`, resource, action)) allowed.push(key);
  }
  return allowed.filter((key) => !key.includes(":") || allowed.includes(key.split(":")[0] ?? ""));
}
