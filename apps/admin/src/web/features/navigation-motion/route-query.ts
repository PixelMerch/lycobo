import type { AdminPageID } from "../../components/admin-pages.js";
/** 只以目标页面的数据请求决定是否等待导航。 */
/** 匹配目标管理页面使用的查询键。 */
export function isPageQuery(page: AdminPageID, key: readonly unknown[]): boolean {
  switch (page) {
    case "users":
      return key[0] === "admin-access" && key[1] === "users";
    case "permissions":
      return key[0] === "admin-access" && key[1] === "roles";
    case "menus":
      return key[0] === "admin-menus";
    case "model-services":
    case "model-catalog":
    case "model-channels":
    case "model-routes":
      return key[0] === "model-services";
    default:
      return false;
  }
}

/** 后台刷新期间继续展示已有缓存数据。 */
/** 判定缺少缓存的目标请求是否阻塞页面切换。 */
export function blocksNavigation(
  page: AdminPageID,
  key: readonly unknown[],
  data: unknown,
): boolean {
  return data === undefined && isPageQuery(page, key);
}
