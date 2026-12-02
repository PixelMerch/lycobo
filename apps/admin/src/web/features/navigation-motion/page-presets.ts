export const pageAnimations = [
  {
    id: "slide",
    label: "横向滑入",
    from: "translateX(32px)",
    to: "translateX(0px)",
    duration: 0.3,
  },
  { id: "fade", label: "淡入", from: "none", to: "none", duration: 0.24 },
  {
    id: "slide-up",
    label: "向上滑入",
    from: "translateY(28px)",
    to: "translateY(0px)",
    duration: 0.3,
  },
  {
    id: "slide-down",
    label: "向下滑入",
    from: "translateY(-28px)",
    to: "translateY(0px)",
    duration: 0.3,
  },
  {
    id: "scale",
    label: "放大进入",
    from: "translateY(8px) scale(.95)",
    to: "translateY(0px) scale(1)",
    duration: 0.32,
  },
  {
    id: "zoom",
    label: "缩小进入",
    from: "scale(1.035)",
    to: "scale(1)",
    duration: 0.3,
  },
  { id: "none", label: "无动画", from: "none", to: "none", duration: 0 },
] as const;
export type PageAnimation = (typeof pageAnimations)[number]["id"];
/** 校验已支持的页面动效名。 */
export function isPageAnimation(value: unknown): value is PageAnimation {
  return pageAnimations.some((preset) => preset.id === value);
}
