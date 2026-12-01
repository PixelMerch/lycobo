import { ProgressBar, Spinner } from "@heroui/react";
import { useLayoutEffect, useRef } from "react";
import { useDisplayPreferences } from "../preferences/display";
import { useMotionEnabled } from "./motion";
import { useDelayedFeedback } from "./use-delayed-feedback";

function beginRouteProgress(
  bar: HTMLDivElement,
  fill: HTMLElement,
  startPosition: string,
  enabled: boolean,
): Animation | null {
  const start = bar.style.visibility === "visible" ? startPosition : "scaleX(0)";
  bar.style.opacity = "1";
  bar.style.visibility = "visible";
  fill.style.transform = enabled ? start : "scaleX(.86)";
  if (!enabled) return null;
  return fill.animate([{ transform: start }, { transform: "scaleX(.86)" }], {
    duration: 12000,
    easing: "cubic-bezier(.12,.8,.2,1)",
    fill: "forwards",
  });
}

function finishRouteProgress(bar: HTMLDivElement, fill: HTMLElement, startPosition: string) {
  // 完成前持续显示进度，避免隐藏后瞬间重现。
  fill.style.transform = "scaleX(1)";
  const completion = fill.animate([{ transform: startPosition }, { transform: "scaleX(1)" }], {
    duration: 100,
    easing: "ease-out",
    fill: "forwards",
  });
  completion.onfinish = () => {
    bar.style.visibility = "hidden";
  };
  return completion;
}

/** 随目标页面加载状态更新进度反馈。 */
export function RouteFeedback({
  pending,
  navigationKey,
}: {
  pending: boolean;
  navigationKey: string;
}) {
  const prefs = useDisplayPreferences();
  const enabled = useMotionEnabled();
  const visible = useDelayedFeedback(pending, navigationKey);
  const root = useRef<HTMLDivElement>(null);
  const last = useRef<string | null>(null);
  const position = useRef("scaleX(0)");
  useLayoutEffect(() => {
    const bar = root.current;
    const fill = bar?.querySelector<HTMLElement>('[data-slot="progress-bar-fill"]');
    if (!bar || !fill || !prefs.progress) return;
    let activeAnimation: Animation | null = null;
    const shouldFinish =
      !pending && last.current === navigationKey && bar.style.visibility === "visible" && enabled;
    if (pending && visible) {
      activeAnimation = beginRouteProgress(bar, fill, position.current, enabled);
      last.current = navigationKey;
    } else if (shouldFinish) {
      activeAnimation = finishRouteProgress(bar, fill, position.current);
    } else {
      bar.style.opacity = "0";
      bar.style.visibility = "hidden";
    }
    return () => {
      position.current = getComputedStyle(fill).transform;
      if (!activeAnimation) return;
      activeAnimation.onfinish = null;
      activeAnimation.cancel();
    };
  }, [pending, visible, navigationKey, enabled, prefs.progress]);
  return (
    <>
      {prefs.progress && (
        <ProgressBar
          ref={root}
          isIndeterminate
          aria-label="页面加载进度"
          aria-hidden={!visible}
          className="navigation-progress"
        >
          <ProgressBar.Track>
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
      )}
      {visible && prefs.pageLoading && (
        <div className="navigation-loading" role="status">
          <Spinner size="lg" />
          <span className="visually-hidden">正在打开页面</span>
        </div>
      )}
    </>
  );
}
