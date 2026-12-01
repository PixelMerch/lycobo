import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { managementRequest } from "../model-services/client";
export const menuSchema = z.object({
  id: z.string(),
  parent_id: z.string().nullable(),
  title: z.string(),
  type: z.enum(["directory", "menu", "button"]),
  page_id: z.string().nullable(),
  permission: z.string(),
  icon: z.string(),
  sort_order: z.number(),
  visible: z.number(),
  protected: z.number(),
});
const targetSchema = z.object({
  id: z.string(),
  label: z.string(),
  permission: z.string(),
  path: z.string(),
  component: z.string(),
  icon: z.string(),
});
export const menuListSchema = z.object({
  entries: z.array(menuSchema),
  targets: z.array(targetSchema),
  modules: z
    .array(
      z.object({
        id: z.string(),
        label: z.string(),
        actions: z.array(z.object({ id: z.string(), label: z.string() })),
      }),
    )
    .optional(),
});
export type MenuEntry = z.infer<typeof menuSchema>;
export type MenuList = z.infer<typeof menuListSchema>;
/** 查询当前管理员可见的导航菜单。 */
export function useNavigation() {
  return useQuery({
    queryKey: ["admin-navigation"],
    queryFn: async () => menuListSchema.parse(await managementRequest("admin-auth/navigation")),
    staleTime: 15000,
  });
}
