import { useSyncExternalStore } from "react";
import { type AdminPageID, isAdminPageID } from "./admin-pages";
import { orderTabs, remainingTabs, type TabCloseScope } from "./tab-state";

const storageKey = "lycobo-admin:tabs:v1";
const pinnedKey = "lycobo-admin:pinned-tabs:v1";
const eventName = "admin-tabs-change";
const fallbackTabs: AdminPageID[] = ["overview"];
function read(key: string): AdminPageID[] {
  try {
    const stored: unknown = JSON.parse(sessionStorage.getItem(key) ?? "[]");
    return Array.isArray(stored) ? stored.filter(isAdminPageID) : [];
  } catch {
    return [];
  }
}
let pinned: AdminPageID[] = [...new Set<AdminPageID>(["overview", ...read(pinnedKey)])];
let tabs = orderTabs([...pinned, ...read(storageKey)], pinned);
function subscribe(callback: () => void) {
  window.addEventListener(eventName, callback);
  return () => window.removeEventListener(eventName, callback);
}
function writeTabs(next: AdminPageID[]) {
  tabs = orderTabs(next, pinned);
  try {
    sessionStorage.setItem(storageKey, JSON.stringify(tabs));
    sessionStorage.setItem(pinnedKey, JSON.stringify(pinned));
  } catch {
    /** 存储写入失败时仍保留当前标签的操作能力。 */
  }
  window.dispatchEvent(new Event(eventName));
}
/** 订阅当前会话打开的管理标签。 */
export function useAdminTabs() {
  return useSyncExternalStore(
    subscribe,
    () => tabs,
    () => fallbackTabs,
  );
}
/** 订阅会话内固定的管理标签。 */
export function usePinnedAdminTabs() {
  return useSyncExternalStore(
    subscribe,
    () => pinned,
    () => fallbackTabs,
  );
}
/** 将访问页加入当前会话的标签栏。 */
export function visitAdminPage(id: AdminPageID) {
  if (!tabs.includes(id)) writeTabs([...tabs, id]);
}
/** 设置某个管理标签是否固定。 */
export function setAdminTabPinned(id: AdminPageID, value: boolean) {
  if (id === "overview") return;
  pinned = value ? [...new Set([...pinned, id])] : pinned.filter((page) => page !== id);
  writeTabs(tabs);
}
/** 按范围关闭允许关闭的管理标签。 */
export function closeAdminTabs(id: AdminPageID, scope: TabCloseScope) {
  const next = remainingTabs(tabs, pinned, id, scope);
  writeTabs(next);
  return next;
}
/** 关闭指定管理标签。 */
export function closeAdminTab(id: AdminPageID) {
  closeAdminTabs(id, "current");
}
/** 关闭指定页以外的未固定标签。 */
export function closeOtherAdminTabs(id: AdminPageID) {
  closeAdminTabs(id, "others");
}
/** 关闭所有未固定的管理标签。 */
export function closeAllAdminTabs() {
  writeTabs([...pinned]);
}
