/** 模型子页面共用权限和查询缓存。 */
export const modelPages = [
  {
    id: "model-services",
    section: "providers",
    label: "中转站",
    description: "配置官网、API 地址与一个 API Key",
    resource: "provider",
    icon: "server",
  },
  {
    id: "model-catalog",
    section: "catalog",
    label: "模型目录",
    description: "管理图片、音乐和视频模型",
    icon: "cube",
    resource: "catalog",
  },
  {
    id: "model-channels",
    section: "channels",
    label: "模型渠道",
    description: "管理模型渠道的调用配置",
    resource: "channel",
    icon: "plug",
  },
  {
    id: "model-routes",
    section: "routes",
    label: "默认渠道",
    description: "选择各功能使用的模型渠道",
    resource: "route",
    icon: "route",
  },
] as const;
export type ModelSection = (typeof modelPages)[number]["section"];

export interface NavigationEntry {
  id: string;
  parent_id: string | null;
  title: string;
  type: "directory" | "menu" | "button";
  page_id: string | null;
  permission: string;
  icon: string;
  sort_order: number;
  visible: number;
  protected: number;
}
/** 根据已配置的模型服务菜单生成固定子页面。 */
/** 将模型配置菜单展开为固定的功能页。 */
export function expandModelNavigation(entries: readonly NavigationEntry[]): NavigationEntry[] {
  return entries.flatMap((entry) => {
    if (entry.type !== "menu" || entry.page_id !== "model-services") return [entry];
    return [
      {
        ...entry,
        type: "directory" as const,
        page_id: null,
        permission: "",
        icon: entry.icon === "settings" ? "cpu" : entry.icon,
      },
      ...modelPages.map((page, index) => ({
        ...entry,
        id: `${entry.id}:${page.section}`,
        parent_id: entry.id,
        title: page.label,
        page_id: page.id,
        icon: page.icon,
        sort_order: index,
      })),
    ];
  });
}
