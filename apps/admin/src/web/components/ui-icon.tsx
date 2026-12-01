import type { Icon } from "@tabler/icons-react";

/** 渲染后台统一的 Tabler 图标。 */
export function UiIcon({
  icon: Component,
  size = 18,
  className,
}: {
  icon: Icon;
  size?: 14 | 18 | 20 | 22 | 28;
  className?: string;
}) {
  return <Component aria-hidden="true" size={size} stroke={2} className={className} />;
}
