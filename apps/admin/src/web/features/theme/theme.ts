import { useSyncExternalStore } from "react";

export type ThemePreference = "light" | "dark" | "system";
const storageKey = "lycobo-admin:theme:v1";
const eventName = "admin-theme-change";
const systemTheme = () =>
  window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
const preference = (): ThemePreference => {
  const value = document.documentElement.dataset.themePreference;
  return value === "dark" || value === "system" ? value : "light";
};
function applyTheme(value: ThemePreference) {
  const root = document.documentElement;
  const resolved = value === "system" ? systemTheme() : value;
  root.dataset.themeSwitching = "";
  root.dataset.themePreference = value;
  root.dataset.theme = resolved;
  root.classList.remove("light", "dark");
  root.classList.add(resolved);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", resolved === "dark" ? "#101114" : "#f6f7f9");
  const release = () => {
    delete root.dataset.themeSwitching;
  };
  requestAnimationFrame(() => requestAnimationFrame(release));
  window.setTimeout(release, 250);
}
/** 保存后台浅深主题偏好。 */
export function setTheme(value: ThemePreference) {
  applyTheme(value);
  try {
    localStorage.setItem(storageKey, value);
  } catch {
    /** 本地持久化失败时仍允许当前会话使用偏好。 */
  }
  window.dispatchEvent(new Event(eventName));
}
function subscribe(callback: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key !== storageKey && event.key !== null) return;
    const value = event.newValue;
    applyTheme(value === "dark" || value === "system" ? value : "light");
    callback();
  };
  const onSystemChange = () => {
    if (preference() === "system") {
      applyTheme("system");
      callback();
    }
  };
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", onSystemChange);
  window.addEventListener(eventName, callback);
  window.addEventListener("storage", onStorage);
  return () => {
    media.removeEventListener("change", onSystemChange);
    window.removeEventListener(eventName, callback);
    window.removeEventListener("storage", onStorage);
  };
}
/** 订阅用户的浅深主题偏好。 */
export function useThemePreference() {
  return useSyncExternalStore(subscribe, preference, (): ThemePreference => "light");
}
/** 获取当前应用的浅色或深色主题。 */
export function useTheme() {
  return useSyncExternalStore(
    subscribe,
    () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"),
    () => "light",
  );
}
