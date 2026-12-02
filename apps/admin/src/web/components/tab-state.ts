export type TabCloseScope = "current" | "left" | "right" | "others" | "all";
/** 对打开的管理标签去重并优先排列固定项。 */
export function orderTabs<T extends string>(opened: readonly T[], pinned: readonly T[]): T[] {
  const unique = [...new Set(opened)];
  return [
    ...unique.filter((id) => pinned.includes(id)),
    ...unique.filter((id) => !pinned.includes(id)),
  ];
}
/** 计算执行关闭操作后保留的标签。 */
export function remainingTabs<T extends string>(
  opened: readonly T[],
  pinned: readonly T[],
  target: T,
  scope: TabCloseScope,
): T[] {
  const index = opened.indexOf(target);
  if (index < 0 && scope !== "all") return [...opened];
  const shouldKeep = {
    current: (id: T) => id !== target,
    left: (_id: T, position: number) => position >= index,
    right: (_id: T, position: number) => position <= index,
    others: (id: T) => id === target,
    all: () => false,
  }[scope];
  return opened.filter((id, position) => pinned.includes(id) || shouldKeep(id, position));
}
