import { type RefObject, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { useDisplayPreferences } from "../preferences/display";

function subscribeReduced(callback: () => void) {
  const media = matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}
/** 判断后台当前是否启用动效。 */
export function useMotionEnabled() {
  const prefs = useDisplayPreferences();
  const reduced = useSyncExternalStore(
    subscribeReduced,
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => true,
  );
  return prefs.animations && !reduced;
}
const tabEase = { duration: 220, easing: "cubic-bezier(.22,1,.36,1)" };

function animateTabItem(item: HTMLLIElement, oldLeft: number | undefined, nextLeft: number) {
  if (oldLeft === undefined) {
    return item.animate(
      [
        { opacity: 0, transform: "translateX(10px) scale(.96)" },
        { opacity: 1, transform: "none" },
      ],
      tabEase,
    );
  }
  if (Math.abs(oldLeft - nextLeft) <= 1) return null;
  return item.animate(
    [{ transform: `translateX(${oldLeft - nextLeft}px)` }, { transform: "translateX(0)" }],
    tabEase,
  );
}

/** 对标签位置变更应用布局动效。 */
export function useTabMotion(listRef: RefObject<HTMLUListElement | null>, signature: string) {
  const enabled = useMotionEnabled();
  const previous = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const validIds = new Set(signature.split("|"));
    const next = new Map<string, number>();
    const running: Animation[] = [];
    for (const item of list.querySelectorAll<HTMLLIElement>(".admin-tab")) {
      const id = item.dataset.page;
      if (!id || !validIds.has(id)) continue;
      const left = item.offsetLeft;
      next.set(id, left);
      if (!enabled) continue;
      const animation = animateTabItem(item, previous.current.get(id), left);
      if (animation) running.push(animation);
    }
    previous.current = next;
    return () => {
      for (const animation of running) animation.cancel();
    };
  }, [listRef, signature, enabled]);
}
/** 同步标签栏选中背景的位置。 */
export function useTabHighlight(
  listRef: RefObject<HTMLUListElement | null>,
  highlightRef: RefObject<HTMLSpanElement | null>,
  activePage: string,
  signature: string,
) {
  const enabled = useMotionEnabled();
  const previous = useRef<{ x: number; width: number } | null>(null);
  useLayoutEffect(() => {
    const list = listRef.current;
    const highlight = highlightRef.current;
    if (!list || !highlight || !signature.split("|").includes(activePage)) return;
    let animation: Animation | undefined;
    const update = (animate: boolean) => {
      const item = list.querySelector<HTMLElement>(`.admin-tab[data-page="${activePage}"]`);
      if (!item) return;
      const x = item.offsetLeft - list.scrollLeft;
      const width = item.offsetWidth;
      if (width === 0) return;
      const old = previous.current;
      if (!animate && old?.x === x && old.width === width) return;
      animation?.cancel();
      highlight.style.width = `${width}px`;
      highlight.style.transform = `translateX(${x}px)`;
      highlight.style.opacity = "1";
      if (animate && enabled && old)
        animation = highlight.animate(
          [
            {
              transform: `translateX(${old.x}px) scaleX(${old.width / width})`,
            },
            { transform: `translateX(${x}px) scaleX(1)` },
          ],
          { duration: 240, easing: "cubic-bezier(.22,1,.36,1)" },
        );
      previous.current = { x, width };
      list.closest(".admin-tabs")?.setAttribute("data-highlight-ready", "true");
    };
    update(true);
    const onScroll = () => update(false);
    list.addEventListener("scroll", onScroll, { passive: true });
    const observer = new ResizeObserver(() => update(false));
    observer.observe(list);
    return () => {
      animation?.cancel();
      observer.disconnect();
      list.removeEventListener("scroll", onScroll);
    };
  }, [listRef, highlightRef, activePage, signature, enabled]);
}
