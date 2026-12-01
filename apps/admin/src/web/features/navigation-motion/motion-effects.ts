import { animate, stagger } from "motion";
import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import { useMotionEnabled } from "./motion";
import { type PageAnimation, pageAnimations } from "./page-presets";

const ease = [0.22, 1, 0.36, 1] as const;

/** 仅对当前页面应用动效，避免复制表单或重复订阅数据。 */
/** 为已加载的管理页面执行进入动效。 */
export function usePageMotion(
  ref: RefObject<HTMLDivElement | null>,
  ready: boolean,
  navigationKey: string,
  presetId: PageAnimation,
) {
  const enabled = useMotionEnabled();
  useLayoutEffect(() => {
    const page = ref.current;
    if (!page || page.dataset.navigationKey !== navigationKey) return;
    const preset = pageAnimations.find((item) => item.id === presetId);
    page.style.opacity = "1";
    page.style.transform = "none";
    if (!ready) {
      // 在入场动画启动前避免提前绘制完整页面。
      page.style.opacity = enabled && presetId !== "none" ? "0" : "1";
      return () => {
        page.style.opacity = "1";
      };
    }
    if (!enabled || !preset || preset.id === "none") return;
    const playback = animate(
      page,
      { opacity: [0, 1], transform: [preset.from, preset.to] },
      { duration: preset.duration, ease },
    );
    return () => {
      playback.stop();
      page.style.opacity = "1";
      page.style.transform = "none";
    };
  }, [ref, ready, navigationKey, enabled, presetId]);
}

/** 侧栏和内容区域共用同一个布局动画变量。 */
/** 同步侧栏和内容区域的布局动画。 */
export function useSidebarMotion(ref: RefObject<HTMLDivElement | null>, collapsed: boolean) {
  const enabled = useMotionEnabled();
  const mounted = useRef(false);
  const positions = useRef(new Map<string, number>());
  useLayoutEffect(() => {
    const shell = ref.current;
    if (!shell) return;
    const width = collapsed ? "56px" : "240px";
    const items = Array.from(shell.querySelectorAll<HTMLElement>(".admin-sidebar .nav-item[href]"));
    const previous = positions.current;
    positions.current = new Map(
      items.map((item) => [item.getAttribute("href") ?? "", item.offsetTop]),
    );
    if (!mounted.current || !enabled) {
      mounted.current = true;
      shell.style.setProperty("--admin-sidebar-width", width);
      return;
    }
    const playback = animate(
      shell,
      { "--admin-sidebar-width": width },
      { type: "spring", duration: 0.32, bounce: 0.12 },
    );
    const entries = items.map((item) => {
      const old = previous.get(item.getAttribute("href") ?? "");
      const delta = old === undefined ? 0 : old - item.offsetTop;
      return animate(
        item,
        {
          opacity: [0.65, 1],
          transform: [`translateY(${delta}px)`, "translateY(0px)"],
        },
        { duration: 0.24, ease },
      );
    });
    return () => {
      playback.stop();
      for (const entry of entries) entry.stop();
      for (const item of items) {
        item.style.opacity = "";
        item.style.transform = "";
      }
    };
  }, [ref, collapsed, enabled]);
}

type RunningOverlay = Map<HTMLElement, { stop: () => void; opacity: string; transform: string }>;

const drawerSectionSelector =
  ":scope > .drawer__header, :scope > .drawer__body, :scope > .drawer__footer, :scope > form > .drawer__header, :scope > form > .drawer__body, :scope > form > .drawer__footer";
const overlayDialogSelector = ".drawer__dialog,.modal__dialog";

function overlayTransforms(drawer: boolean, placement: string | null) {
  if (!drawer) return { from: "translateY(16px) scale(.94)", to: "translateY(0px) scale(1)" };
  if (placement === "top") return { from: "translateY(-36px)", to: "translateY(0px)" };
  if (placement === "bottom") return { from: "translateY(36px)", to: "translateY(0px)" };
  return {
    from: placement === "left" ? "translateX(-44px)" : "translateX(44px)",
    to: "translateX(0px)",
  };
}

function animateDrawerSections(panel: HTMLElement, running: RunningOverlay) {
  const sections = Array.from(panel.querySelectorAll<HTMLElement>(drawerSectionSelector));
  for (const [index, section] of sections.entries()) {
    const original = { opacity: section.style.opacity, transform: section.style.transform };
    const content = animate(
      section,
      { opacity: [0, 1], transform: ["translateY(10px)", "translateY(0px)"] },
      { duration: 0.2, delay: stagger(0.035)(index, sections.length), ease },
    );
    running.set(section, { stop: () => content.stop(), ...original });
  }
}

function stopContainedOverlays(target: Element, running: RunningOverlay) {
  for (const [element, playback] of running) {
    if (!target.contains(element)) continue;
    playback.stop();
    running.delete(element);
  }
}

function enterAddedOverlays(node: Node, enter: (panel: HTMLElement) => void) {
  if (!(node instanceof HTMLElement)) return;
  if (node.matches(overlayDialogSelector)) enter(node);
  for (const panel of node.querySelectorAll<HTMLElement>(overlayDialogSelector)) enter(panel);
}

function processOverlayRecord(
  record: MutationRecord,
  running: RunningOverlay,
  enter: (panel: HTMLElement) => void,
) {
  if (
    record.type === "attributes" &&
    record.target instanceof Element &&
    record.target.getAttribute("data-exiting") === "true"
  ) {
    stopContainedOverlays(record.target, running);
  }
  for (const node of record.addedNodes) enterAddedOverlays(node, enter);
}

/** 为 HeroUI 弹层应用进入动效，沿用官方生命周期和焦点管理。 */
export function useOverlayEntrance() {
  const enabled = useMotionEnabled();
  useEffect(() => {
    if (!enabled) return;
    const running: RunningOverlay = new Map();
    const seen = new WeakSet<Element>();
    const enter = (panel: HTMLElement) => {
      if (seen.has(panel) || panel.closest('[data-exiting="true"]')) return;
      seen.add(panel);
      const drawer = panel.classList.contains("drawer__dialog");
      const { from, to } = overlayTransforms(drawer, panel.getAttribute("data-placement"));
      const opacity = panel.style.opacity;
      const transform = panel.style.transform;
      const playback = animate(
        panel,
        { opacity: [0.45, 1], transform: [from, to] },
        drawer ? { type: "spring", duration: 0.3, bounce: 0.1 } : { duration: 0.26, ease },
      );
      running.set(panel, { stop: () => playback.stop(), opacity, transform });
      if (drawer) animateDrawerSections(panel, running);
    };
    const observer = new MutationObserver((records) => {
      for (const record of records) processOverlayRecord(record, running, enter);
      for (const [element, playback] of running) {
        if (element.isConnected) continue;
        playback.stop();
        running.delete(element);
      }
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-exiting"],
    });
    return () => {
      observer.disconnect();
      for (const [element, playback] of running) {
        playback.stop();
        element.style.opacity = playback.opacity;
        element.style.transform = playback.transform;
      }
    };
  }, [enabled]);
}
