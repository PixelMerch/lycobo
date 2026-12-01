import { isPageAnimation, type PageAnimation } from "../navigation-motion/page-presets.js";
export const controlRadii = [0, 0.25, 0.5, 0.75, 1] as const;
export type ControlRadius = (typeof controlRadii)[number];
/** 校验已支持的控件圆角偏好。 */
export function isControlRadius(value: unknown): value is ControlRadius {
  return controlRadii.some((radius) => radius === value);
}
export const displayDefaults = {
  radius: 0.5,
  layout: "sidebar",
  content: "fluid",
  tabs: true,
  breadcrumb: true,
  animation: "slide",
  animations: true,
  shortcuts: true,
  progress: true,
  pageLoading: true,
} as const;
export type DisplayPreferences = {
  radius: ControlRadius;
  layout: "sidebar" | "compact" | "top" | "focus";
  content: "fluid" | "fixed";
  tabs: boolean;
  breadcrumb: boolean;
  animation: PageAnimation;
  animations: boolean;
  shortcuts: boolean;
  progress: boolean;
  pageLoading: boolean;
};
/** 读取并校验本地显示偏好。 */
export function parseDisplay(value: string | null): DisplayPreferences {
  let source: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(value ?? "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
      source = Object.fromEntries(Object.entries(parsed));
  } catch {
    /** 存量设置无效时使用默认值。 */
  }
  return {
    radius: isControlRadius(source.radius) ? source.radius : displayDefaults.radius,
    layout:
      source.layout === "compact" || source.layout === "top" || source.layout === "focus"
        ? source.layout
        : "sidebar",
    content: source.content === "fixed" ? "fixed" : "fluid",
    tabs: typeof source.tabs === "boolean" ? source.tabs : true,
    breadcrumb: typeof source.breadcrumb === "boolean" ? source.breadcrumb : true,
    animation: isPageAnimation(source.animation) ? source.animation : "slide",
    animations: typeof source.animations === "boolean" ? source.animations : true,
    shortcuts: typeof source.shortcuts === "boolean" ? source.shortcuts : true,
    progress: typeof source.progress === "boolean" ? source.progress : true,
    pageLoading: typeof source.pageLoading === "boolean" ? source.pageLoading : true,
  };
}
