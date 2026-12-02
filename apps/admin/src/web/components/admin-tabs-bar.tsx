import { Button, Dropdown, Link, Tooltip } from "@heroui/react";
import {
  IconArrowLeft,
  IconArrowRight,
  IconArrowsHorizontal,
  IconExternalLink,
  IconLayoutGrid,
  IconList,
  IconMaximize,
  IconMinimize,
  IconPin,
  IconRefresh,
  IconX,
} from "@tabler/icons-react";
import { useEffect, useRef } from "react";
import { usePermission } from "../features/auth/session";
import { useTranslate } from "../features/theme/preferences";
import { type AdminPageID, adminLocation, adminPage } from "./admin-pages";
import {
  closeAdminTabs,
  setAdminTabPinned,
  useAdminTabs,
  usePinnedAdminTabs,
  visitAdminPage,
} from "./admin-tabs";
import { remainingTabs, type TabCloseScope } from "./tab-state";
import { UiIcon } from "./ui-icon";
import { useAdminPage } from "./use-admin-page";
import "./admin-tabs.css";
import {
  useMotionEnabled,
  useTabHighlight,
  useTabMotion,
} from "../features/navigation-motion/motion";

/** 渲染打开的页面及关闭、固定和刷新动作。 */
export function AdminTabs({
  onRefresh,
  maximized,
  onToggleMaximize,
}: {
  onRefresh: () => void;
  maximized: boolean;
  onToggleMaximize: () => void;
}) {
  const t = useTranslate();
  const tabs = useAdminTabs();
  const pinned = usePinnedAdminTabs();
  const activePage = useAdminPage();
  const can = usePermission();
  const listRef = useRef<HTMLUListElement>(null);
  const visibleTabs = tabs.filter((page) => can(adminPage(page).permission));
  const highlightRef = useRef<HTMLSpanElement>(null);
  const closingRef = useRef(false);
  const motionEnabled = useMotionEnabled();
  const signature = visibleTabs.join("|");
  useTabMotion(listRef, signature);
  useTabHighlight(listRef, highlightRef, activePage, signature);
  const isPinned = pinned.includes(activePage);
  const activeIndex = visibleTabs.indexOf(activePage);
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const reveal = () =>
      list.children.item(activeIndex)?.scrollIntoView({ block: "nearest", inline: "nearest" });
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(list);
    return () => observer.disconnect();
  }, [activeIndex]);
  async function close(page: AdminPageID, scope: TabCloseScope) {
    if (closingRef.current) return;
    closingRef.current = true;
    try {
      const remaining = remainingTabs(visibleTabs, pinned, page, scope);
      if (motionEnabled) await animateClosingTabs(listRef.current, remaining);
      const currentPage = adminLocation(window.location.hash).id;
      const oldIndex = visibleTabs.indexOf(page);
      const next = closeAdminTabs(page, scope).filter((id) => can(adminPage(id).permission));
      if (!next.includes(currentPage)) {
        const target = next[Math.min(oldIndex, next.length - 1)] ?? next[0];
        if (target) window.location.hash = target;
        else visitAdminPage(currentPage);
      }
    } finally {
      closingRef.current = false;
    }
  }
  const disabled = (scope: TabCloseScope) =>
    remainingTabs(visibleTabs, pinned, activePage, scope).length === visibleTabs.length;
  return (
    <nav className="admin-tabs" aria-label="已打开的页面">
      <div className="admin-tabs-scroller">
        <span ref={highlightRef} className="admin-tabs-highlight" aria-hidden="true" />
        <ul className="admin-tabs-list" ref={listRef}>
          {visibleTabs.map((page) => {
            const meta = adminPage(page);
            const fixed = pinned.includes(page);
            return (
              <li
                key={page}
                data-page={page}
                className="admin-tab"
                data-active={page === activePage}
              >
                <Link
                  href={`#${page}`}
                  className="admin-tab-link"
                  aria-current={page === activePage ? "page" : false}
                >
                  <UiIcon icon={meta.icon} size={14} />
                  <span>{t(meta.label)}</span>
                </Link>
                {fixed ? (
                  <span className="admin-tab-pin" title="固定标签">
                    <UiIcon icon={IconPin} size={14} />
                  </span>
                ) : (
                  <Button
                    isIconOnly
                    variant="ghost"
                    size="sm"
                    className="admin-tab-close"
                    aria-label={`关闭${t(meta.label)}`}
                    onPress={() => void close(page, "current")}
                  >
                    <UiIcon icon={IconX} size={14} />
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <div className="admin-tabs-actions">
        <TabActions
          activePage={activePage}
          isPinned={isPinned}
          maximized={maximized}
          disabled={disabled}
          onRefresh={onRefresh}
          onToggleMaximize={onToggleMaximize}
          onClose={close}
        />
        <Tooltip>
          <Button
            isIconOnly
            variant="ghost"
            size="sm"
            className="admin-tabs-action"
            aria-label="刷新标签页"
            onPress={onRefresh}
          >
            <UiIcon icon={IconRefresh} size={18} />
          </Button>
          <Tooltip.Content>重新加载</Tooltip.Content>
        </Tooltip>
        <Tooltip>
          <Button
            isIconOnly
            variant="ghost"
            size="sm"
            className="admin-tabs-action"
            aria-label={maximized ? "还原页面" : "最大化页面"}
            onPress={onToggleMaximize}
          >
            <UiIcon icon={maximized ? IconMinimize : IconMaximize} size={18} />
          </Button>
          <Tooltip.Content>{maximized ? "还原页面" : "最大化页面"}</Tooltip.Content>
        </Tooltip>
      </div>
    </nav>
  );
}

async function animateClosingTabs(list: HTMLUListElement | null, remaining: AdminPageID[]) {
  const animations = Array.from(list?.querySelectorAll<HTMLElement>(".admin-tab") ?? [])
    .filter((item) => !remaining.some((page) => page === item.dataset.page))
    .map((item) =>
      item.animate(
        [
          { opacity: 1, transform: "scale(1)" },
          { opacity: 0, transform: "scale(.94)" },
        ],
        { duration: 110, easing: "ease-in" },
      ),
    );
  await Promise.allSettled(animations.map((animation) => animation.finished));
  for (const animation of animations) animation.cancel();
}

function TabActions({
  activePage,
  isPinned,
  maximized,
  disabled,
  onRefresh,
  onToggleMaximize,
  onClose,
}: {
  activePage: AdminPageID;
  isPinned: boolean;
  maximized: boolean;
  disabled: (scope: TabCloseScope) => boolean;
  onRefresh: () => void;
  onToggleMaximize: () => void;
  onClose: (page: AdminPageID, scope: TabCloseScope) => Promise<void>;
}) {
  return (
    <Dropdown>
      <Button
        isIconOnly
        variant="ghost"
        size="sm"
        className="admin-tabs-action"
        aria-label="标签页操作"
      >
        <UiIcon icon={IconLayoutGrid} size={18} />
      </Button>
      <Dropdown.Popover placement="bottom end">
        <Dropdown.Menu
          aria-label="标签页操作"
          onAction={(key) => {
            if (key === "pin") setAdminTabPinned(activePage, !isPinned);
            if (key === "maximize") onToggleMaximize();
            if (key === "refresh") onRefresh();
            if (key === "new-window")
              window.open(
                `${window.location.origin}/#${activePage}`,
                "_blank",
                "noopener,noreferrer",
              );
            if (
              key === "current" ||
              key === "left" ||
              key === "right" ||
              key === "others" ||
              key === "all"
            )
              void onClose(activePage, key);
          }}
        >
          <Dropdown.Section>
            <Dropdown.Item id="current" isDisabled={isPinned} textValue="关闭当前标签页">
              <UiIcon icon={IconX} size={18} />
              关闭当前标签页
            </Dropdown.Item>
            <Dropdown.Item
              id="pin"
              isDisabled={activePage === "overview"}
              textValue={isPinned ? "取消固定" : "固定标签页"}
            >
              <UiIcon icon={IconPin} size={18} />
              {isPinned ? "取消固定" : "固定标签页"}
            </Dropdown.Item>
            <Dropdown.Item id="maximize" textValue={maximized ? "还原页面" : "最大化页面"}>
              <UiIcon icon={maximized ? IconMinimize : IconMaximize} size={18} />
              {maximized ? "还原页面" : "最大化页面"}
            </Dropdown.Item>
            <Dropdown.Item id="refresh" textValue="重新加载">
              <UiIcon icon={IconRefresh} size={18} />
              重新加载
            </Dropdown.Item>
            <Dropdown.Item id="new-window" textValue="在新窗口打开">
              <UiIcon icon={IconExternalLink} size={18} />
              在新窗口打开
            </Dropdown.Item>
          </Dropdown.Section>
          <Dropdown.Section>
            <Dropdown.Item id="left" isDisabled={disabled("left")} textValue="关闭左侧标签页">
              <UiIcon icon={IconArrowLeft} size={18} />
              关闭左侧标签页
            </Dropdown.Item>
            <Dropdown.Item id="right" isDisabled={disabled("right")} textValue="关闭右侧标签页">
              <UiIcon icon={IconArrowRight} size={18} />
              关闭右侧标签页
            </Dropdown.Item>
          </Dropdown.Section>
          <Dropdown.Section>
            <Dropdown.Item id="others" isDisabled={disabled("others")} textValue="关闭其他标签页">
              <UiIcon icon={IconArrowsHorizontal} size={18} />
              关闭其他标签页
            </Dropdown.Item>
            <Dropdown.Item id="all" isDisabled={disabled("all")} textValue="关闭全部标签页">
              <UiIcon icon={IconList} size={18} />
              关闭全部标签页
            </Dropdown.Item>
          </Dropdown.Section>
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
