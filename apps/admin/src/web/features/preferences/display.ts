import { useSyncExternalStore } from "react";
import { type DisplayPreferences, displayDefaults, parseDisplay } from "./schema";

export { displayDefaults, parseDisplay } from "./schema";

const key = "lycobo-admin:display:v1";
const event = "admin-display-change";
function load() {
  try {
    return parseDisplay(localStorage.getItem(key));
  } catch {
    return { ...displayDefaults };
  }
}
let current: DisplayPreferences = load();
function apply() {
  const root = document.documentElement;
  root.dataset.adminRadius = String(current.radius);
  root.style.setProperty("--radius-control", `${current.radius * 16}px`);
  root.dataset.adminLayout = current.layout;
  root.dataset.adminContent = current.content;
  root.dataset.adminTabs = String(current.tabs);
  root.dataset.adminBreadcrumb = String(current.breadcrumb);
  root.dataset.adminAnimation = current.animations ? current.animation : "none";
  root.dataset.adminMotion = current.animations ? "on" : "off";
}
apply();
/** 保存并同步管理界面显示偏好。 */
export function setDisplay(patch: Partial<DisplayPreferences>) {
  current = parseDisplay(JSON.stringify({ ...current, ...patch }));
  apply();
  try {
    localStorage.setItem(key, JSON.stringify(current));
  } catch {
    /** 本地存储写入失败时仍允许当前标签继续使用。 */
  }
  window.dispatchEvent(new Event(event));
}
function subscribe(callback: () => void) {
  const onStorage = (e: StorageEvent) => {
    if (e.key !== key && e.key !== null) return;
    current = e.key === null ? { ...displayDefaults } : parseDisplay(e.newValue);
    apply();
    callback();
  };
  window.addEventListener(event, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(event, callback);
    window.removeEventListener("storage", onStorage);
  };
}
/** 订阅后台布局和动效偏好。 */
export function useDisplayPreferences() {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => displayDefaults,
  );
}
/** 打开后台显示偏好。 */
export const requestSettings = () => window.dispatchEvent(new Event("admin-open-settings"));
