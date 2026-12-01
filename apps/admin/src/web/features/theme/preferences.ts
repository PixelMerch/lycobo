import { useSyncExternalStore } from "react";

export { accents } from "./palette-catalog";

import { normalizeAccent } from "./palette-catalog";
export type Locale = "zh-CN" | "zh-TW" | "en";
const eventName = "admin-preferences-change";
const accentKey = "lycobo-admin:accent:v1";
const localeKey = "lycobo-admin:locale:v1";
function notify() {
  window.dispatchEvent(new Event(eventName));
}
function persist(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /** 本地持久化失败时仍允许当前会话使用偏好。 */
  }
}
function applyAccent(id: string) {
  const selected = normalizeAccent(id);
  const root = document.documentElement;
  root.dataset.accent = selected;
  root.dataset.designTheme = selected;
  root.style.removeProperty("--accent");
  return selected;
}
applyAccent(document.documentElement.dataset.accent ?? "default");
/** 更新后台主题色偏好。 */
export function setAccent(id: string) {
  const selected = applyAccent(id);
  persist(accentKey, selected);
  notify();
}
/** 保存后台语言偏好。 */
export function setLocale(locale: Locale) {
  document.documentElement.lang = locale;
  document.documentElement.dataset.locale = locale;
  persist(localeKey, locale);
  notify();
}
function subscribe(callback: () => void) {
  const storage = (event: StorageEvent) => {
    if (event.key === accentKey) setAccent(event.newValue ?? "default");
    if (event.key === localeKey)
      setLocale(event.newValue === "en" || event.newValue === "zh-TW" ? event.newValue : "zh-CN");
    callback();
  };
  window.addEventListener(eventName, callback);
  window.addEventListener("storage", storage);
  return () => {
    window.removeEventListener(eventName, callback);
    window.removeEventListener("storage", storage);
  };
}
/** 订阅后台主题色偏好。 */
export function useAccent() {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.dataset.accent ?? "default",
    () => "default",
  );
}
function readDocumentLocale(): Locale {
  const value = document.documentElement.dataset.locale;
  if (value === "en" || value === "zh-TW") return value;
  return "zh-CN";
}
/** 订阅后台语言偏好。 */
export function useLocale() {
  return useSyncExternalStore(subscribe, readDocumentLocale, (): Locale => "zh-CN");
}
const messages: Record<string, [string, string]> = {
  浅色: ["淺色", "Light"],
  深色: ["深色", "Dark"],
  跟随系统: ["跟隨系統", "System"],
  搜索: ["搜尋", "Search"],
  搜索页面: ["搜尋頁面", "Search pages"],
  进入全屏: ["進入全螢幕", "Enter fullscreen"],
  退出全屏: ["離開全螢幕", "Exit fullscreen"],
  默认蓝: ["預設藍", "Blue"],
  湖水青: ["湖水青", "Cyan"],
  鸢尾紫: ["鳶尾紫", "Purple"],
  松柏绿: ["松柏綠", "Green"],
  珊瑚红: ["珊瑚紅", "Red"],
  琥珀橙: ["琥珀橙", "Amber"],
  管理首页: ["管理首頁", "Dashboard"],
  系统管理: ["系統管理", "System"],
  用户管理: ["使用者管理", "Users"],
  角色管理: ["角色管理", "Roles"],
  菜单管理: ["選單管理", "Menus"],
  模型服务: ["模型服務", "Models"],
  中转站: ["中轉站", "Providers"],
  模型渠道: ["模型渠道", "Channels"],
  默认渠道: ["預設渠道", "Default routes"],
  系统状态: ["系統狀態", "Status"],
  登录页面: ["登入頁面", "Sign in"],
  管理后台: ["管理後台", "Admin"],
  刷新当前页面: ["重新整理目前頁面", "Refresh page"],
  退出登录: ["登出", "Sign out"],
  切换侧栏: ["切換側欄", "Toggle sidebar"],
  设置: ["設定", "Settings"],
  主题色: ["主題色", "Accent color"],
  语言: ["語言", "Language"],
  外观设置: ["外觀設定", "Appearance settings"],
  外观模式: ["外觀模式", "Color mode"],
  恢复默认: ["恢復預設", "Reset preferences"],
  关闭设置: ["關閉設定", "Close settings"],
  界面偏好: ["介面偏好", "Preferences"],
  "语言用于导航和顶部工具栏，业务内容保留中文。": [
    "語言適用於導覽與頂部工具列，業務內容保留中文。",
    "Language applies to navigation and header tools. Business content remains in Chinese.",
  ],
};
/** 按后台语言偏好转换可用界面文案。 */
export function useTranslate() {
  const locale = useLocale();
  return (text: string) =>
    locale === "zh-CN" ? text : (messages[text]?.[locale === "en" ? 1 : 0] ?? text);
}
