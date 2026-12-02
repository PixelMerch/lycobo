import { dashboardToolPaths } from "../../lib/dashboard-paths";
/** 可从专区开始的工具及其工作区地址，保留已保存的工具标识。 */
export const commerceTools = [
  { id: "create", href: dashboardToolPaths.create },
  { id: "textile", href: dashboardToolPaths.textile, legacyId: "textile-set" },
  { id: "variation", href: dashboardToolPaths.variation, legacyId: "smart-variation" },
  { id: "replica", href: dashboardToolPaths.replica },
] as const;

export type CommerceTool = (typeof commerceTools)[number];
export type CommerceToolId = CommerceTool["id"];

/** 读取专区当前选择，未知工具回退到主图制作。 */
export function commerceToolFromSearch(search: string): CommerceTool {
  const id = new URLSearchParams(search).get("tool");
  return commerceTools.find((tool) => tool.id === id) ?? commerceTools[0];
}

/** 返回电商工具对应的工作区地址。 */
export function commerceToolHref(id: CommerceToolId) {
  return commerceTools.find((tool) => tool.id === id)?.href ?? dashboardToolPaths.create;
}
