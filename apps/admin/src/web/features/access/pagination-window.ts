export type PageItem = number | "gap-start" | "gap-end";

/** 最多展示五个数字页码，中间保留三页窗口并固定首尾页。 */
/** 计算含首尾页和省略占位的可见页码。 */
export function pageItems(page: number, pages: number): PageItem[] {
  if (pages <= 5) return Array.from({ length: pages }, (_, index) => index + 1);
  if (page <= 3) return [1, 2, 3, 4, "gap-end", pages];
  if (page >= pages - 2) return [1, "gap-start", pages - 3, pages - 2, pages - 1, pages];
  return [1, "gap-start", page - 1, page, page + 1, "gap-end", pages];
}

/** 校验跳转页码是否为有效整数。 */
export function parseJumpPage(value: string, pages: number): number | null {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const page = Number(trimmed);
  return Number.isSafeInteger(page) && page >= 1 && page <= pages ? page : null;
}
