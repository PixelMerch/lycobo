import { z } from "zod";

/** 管理员角色数据结构校验模式。 */
export const roleSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  permissions: z.array(z.string()),
  created_at: z.string().optional(),
  member_count: z.number().optional(),
});

/** 管理员账号数据结构校验模式。 */
export const userSchema = z.object({
  id: z.string(),
  account: z.string(),
  is_super_admin: z.number(),
  disabled_at: z.string().nullable(),
  role_ids: z.array(z.string()),
  created_at: z.string(),
});

/** 后台权限模块树校验模式。 */
export const modulesSchema = z.array(
  z.object({
    id: z.string(),
    label: z.string(),
    actions: z.array(z.object({ id: z.string(), label: z.string() })),
  }),
);

export type Role = z.infer<typeof roleSchema>;
export type User = z.infer<typeof userSchema>;
export type Modules = z.infer<typeof modulesSchema>;
export type AccessEdit = { id?: string; user?: User; role?: Role };
export type AccessFilters = { query: string; status: string; role: string };

function matchesUserStatus(user: User, status: string) {
  if (status === "all") return true;
  return status === "enabled" ? !user.disabled_at : !!user.disabled_at;
}

function matchesUserKeyword(user: User, roles: Role[], keyword: string) {
  if (!keyword) return true;
  if (user.id.includes(keyword) || user.account.toLowerCase().includes(keyword)) return true;
  return roles
    .filter((role) => user.role_ids.includes(role.id))
    .some((role) => role.name.toLowerCase().includes(keyword));
}

/** 按状态、角色与关键词筛选管理员列表。 */
export function filterAccessUsers(users: User[], roles: Role[], filters: AccessFilters) {
  const keyword = filters.query.trim().toLowerCase();
  return users.filter(
    (user) =>
      matchesUserStatus(user, filters.status) &&
      (filters.role === "all" || user.role_ids.includes(filters.role)) &&
      matchesUserKeyword(user, roles, keyword),
  );
}

/** 按名称与备注关键词筛选角色列表。 */
export function filterAccessRoles(roles: Role[], query: string) {
  const keyword = query.trim().toLowerCase();
  return roles.filter(
    (role) =>
      !keyword ||
      role.name.toLowerCase().includes(keyword) ||
      role.description.toLowerCase().includes(keyword),
  );
}

/** 格式化管理员或角色记录的创建时间。 */
export function formatAccessDate(value?: string) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("zh-CN", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}
