import { z } from "zod";
import { permissionKeys } from "./permissions.js";
export const menuTargets = [
  {
    id: "overview",
    label: "管理首页",
    permission: "overview",
    path: "#overview",
    component: "dashboard/dashboard",
    icon: "home",
  },
  {
    id: "users",
    label: "用户管理",
    permission: "users",
    path: "#users",
    component: "administrators/access (users)",
    icon: "users",
  },
  {
    id: "permissions",
    label: "角色管理",
    permission: "permissions",
    path: "#permissions",
    component: "administrators/access (roles)",
    icon: "shield",
  },
  {
    id: "menus",
    label: "菜单管理",
    permission: "menus",
    path: "#menus",
    component: "menus/menu-management",
    icon: "menu",
  },
  {
    id: "model-services",
    label: "模型服务",
    permission: "model-services",
    path: "#model-services",
    component: "model-services/model-services",
    icon: "settings",
  },
  {
    id: "system",
    label: "系统状态",
    permission: "system",
    path: "#service-status",
    component: "dashboard/dashboard",
    icon: "activity",
  },
];
export const menuInputSchema = z.strictObject({
  parentId: z.uuid().nullable(),
  title: z.string().trim().min(1).max(40),
  type: z.enum(["directory", "menu", "button"]),
  pageId: z.string().nullable(),
  permission: z.string().max(100),
  icon: z.enum(["home", "users", "shield", "menu", "settings", "activity", "folder"]),
  sortOrder: z.number().int().min(0).max(9999),
  visible: z.boolean(),
});
export type MenuInput = z.infer<typeof menuInputSchema>;
export const menuEntrySchema = z.object({
  id: z.uuid(),
  parent_id: z.uuid().nullable(),
  title: z.string(),
  type: z.enum(["directory", "menu", "button"]),
  page_id: z.string().nullable(),
  permission: z.string(),
  icon: z.string(),
  sort_order: z.number(),
  visible: z.number(),
  protected: z.number(),
});
export type MenuEntry = z.infer<typeof menuEntrySchema>;
/** 菜单名称和顺序只影响展示，不能创建路由或授予 API 权限。 */
/** 验证菜单层级、绑定目标和保护规则。 */
export function validateMenu(input: MenuInput, entries: MenuEntry[], id?: string) {
  const previous = entries.find((row) => row.id === id);
  if (id && !previous) throw new Error("MENU_NOT_FOUND");
  if (
    previous?.protected &&
    (!input.visible ||
      previous.type !== input.type ||
      previous.page_id !== input.pageId ||
      previous.parent_id !== input.parentId)
  )
    throw new Error("MENU_PROTECTED");
  const parent = entries.find((row) => row.id === input.parentId);
  if (input.parentId && !parent) throw new Error("MENU_PARENT_MISSING");
  validateParents(parent, entries, id);
  validateTarget(input, parent, entries, id);
  if (
    entries.some(
      (row) => row.id !== id && row.parent_id === input.parentId && row.title === input.title,
    )
  )
    throw new Error("MENU_DUPLICATE_TITLE");
  if (
    input.type === "button" &&
    entries.some(
      (row) =>
        row.id !== id && row.parent_id === input.parentId && row.permission === input.permission,
    )
  )
    throw new Error("MENU_DUPLICATE_PERMISSION");
  const children = entries.filter((row) => row.parent_id === id);
  if (
    children.some(
      (child) =>
        input.type === "button" ||
        (input.type === "menu" &&
          (child.type !== "button" || !child.permission.startsWith(`${input.permission}:`))) ||
        (input.type === "directory" && child.type === "button"),
    )
  )
    throw new Error("MENU_CHILDREN_INVALID");
}

function validateParents(parent: MenuEntry | undefined, entries: MenuEntry[], id?: string) {
  let cursor = parent;
  const seen = new Set<string>();
  while (cursor) {
    if (cursor.id === id || seen.has(cursor.id)) throw new Error("MENU_CYCLE");
    seen.add(cursor.id);
    cursor = entries.find((row) => row.id === cursor?.parent_id);
  }
  if (seen.size > 4) throw new Error("MENU_TOO_DEEP");
}

function validateTarget(
  input: MenuInput,
  parent: MenuEntry | undefined,
  entries: MenuEntry[],
  id?: string,
) {
  if (input.type === "button") {
    validateButton(input, parent);
    return;
  }
  if (parent && parent.type !== "directory") throw new Error("MENU_PARENT_INVALID");
  if (input.type === "directory") {
    if (input.pageId !== null || input.permission !== "") throw new Error("MENU_DIRECTORY_INVALID");
  } else {
    const target = menuTargets.find((target) => target.id === input.pageId);
    if (!target || target.permission !== input.permission) throw new Error("MENU_TARGET_INVALID");
    if (entries.some((row) => row.id !== id && row.page_id === input.pageId))
      throw new Error("MENU_DUPLICATE_TARGET");
  }
}

function validateButton(input: MenuInput, parent: MenuEntry | undefined) {
  if (
    parent?.type !== "menu" ||
    !input.permission.startsWith(`${parent.permission}:`) ||
    !permissionKeys.includes(input.permission) ||
    input.pageId !== null
  )
    throw new Error("MENU_BUTTON_INVALID");
}
