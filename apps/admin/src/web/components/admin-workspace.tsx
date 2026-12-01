import { Button, Link, Modal } from "@heroui/react";
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { lazy, type RefObject, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useAdminSession, usePermission } from "../features/auth/session";
import { Dashboard } from "../features/dashboard/dashboard";
import {
  useOverlayEntrance,
  usePageMotion,
  useSidebarMotion,
} from "../features/navigation-motion/motion-effects";
import {
  requestSettings,
  setDisplay,
  useDisplayPreferences,
} from "../features/preferences/display";
import {
  isScreenLocked,
  requestScreenLock,
  ScreenLockBoundary,
} from "../features/screen-lock/screen-lock";
import { AdminHeader } from "./admin-header";
import { AdminNavigation, AdminSidebar } from "./admin-navigation";
import type { AdminPageID } from "./admin-pages";
import { visitAdminPage } from "./admin-tabs";
import { AdminTabs } from "./admin-tabs-bar";
import { PageSkeleton } from "./page-loading";
import { useAdminLocation, useAdminPage } from "./use-admin-page";

import "./system-shell.css";
import "../features/navigation-motion/navigation-motion.css";
import { RouteFeedback } from "../features/navigation-motion/route-feedback";
import { blocksNavigation } from "../features/navigation-motion/route-query";

const loadAccess = () => import("../features/administrators/access");
const loadModelServices = () => import("../features/model-services/model-services");
const MenuManagement = lazy(() => import("../features/administrators/menu-management"));
const AdministratorAccess = lazy(loadAccess);
const ModelServices = lazy(loadModelServices);

/** 空闲时预取高频页面，减少首次访问等待。 */
function prefetchPages() {
  const idle = window.requestIdleCallback ?? ((callback: () => void) => setTimeout(callback, 1));
  idle(() => {
    void loadAccess();
    void loadModelServices();
  });
}

function PageReady({
  navigationKey,
  onReady,
}: {
  navigationKey: string;
  onReady: (key: string) => void;
}) {
  useEffect(() => onReady(navigationKey), [navigationKey, onReady]);
  return null;
}

/** 组合已登录员工的管理工作区。 */
export default function AdminWorkspace() {
  const prefs = useDisplayPreferences();
  const session = useAdminSession();
  const page = useAdminPage();
  const location = useAdminLocation();
  const can = usePermission();
  const queryClient = useQueryClient();
  const [collapsed, setCollapsed] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [maximized, setMaximized] = useState(false);
  const required = window.location.hash === "#service-status" ? "system" : location.permission;

  const navigationKey = `${page}-${refreshKey}`;
  const [readyKey, setReadyKey] = useState("");
  const [settledKey, setSettledKey] = useState("");
  const onReady = useCallback((key: string) => setReadyKey(key), []);
  const fetching = useIsFetching({
    predicate: (query) => blocksNavigation(page, query.queryKey, query.state.data),
  });
  const pending = settledKey !== navigationKey && can(required);
  const shellRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  useSidebarMotion(shellRef, collapsed || prefs.layout === "compact");
  usePageMotion(pageRef, !pending, navigationKey, prefs.animation);
  useOverlayEntrance();
  useEffect(() => {
    if (readyKey === navigationKey && fetching === 0) setSettledKey(navigationKey);
  }, [readyKey, navigationKey, fetching]);

  useEffect(() => {
    visitAdminPage(page);
  }, [page]);

  useEffect(() => {
    prefetchPages();
  }, []);

  const refresh = () => {
    setRefreshKey((value) => value + 1);
    void queryClient.invalidateQueries();
  };

  useEffect(() => {
    if (!maximized) return;
    const restore = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !document.querySelector('[role="dialog"]')) setMaximized(false);
    };
    window.addEventListener("keydown", restore);
    return () => window.removeEventListener("keydown", restore);
  }, [maximized]);

  function toggleSidebar() {
    if (prefs.layout !== "sidebar") {
      setDisplay({ layout: "sidebar" });
      setCollapsed(false);
    } else setCollapsed((value) => !value);
  }
  useAdminShortcuts(prefs.shortcuts, toggleSidebar, refresh);

  return (
    <ScreenLockBoundary
      key={session.data?.id}
      account={session.data?.account ?? ""}
      accountId={session.data?.id ?? ""}
    >
      <div
        ref={shellRef}
        data-motion-shell="true"
        className="admin-shell"
        data-collapsed={collapsed || prefs.layout === "compact"}
        data-content-maximized={maximized}
      >
        <Link href="#main-content" className="skip-link">
          跳转到主要内容
        </Link>
        <AdminSidebar collapsed={collapsed || prefs.layout === "compact"} />
        <div className="admin-main">
          <AdminHeader
            onRefresh={refresh}
            onToggleSidebar={toggleSidebar}
            collapsed={collapsed || prefs.layout !== "sidebar"}
          />
          <div className="top-navigation">
            <AdminNavigation horizontal />
          </div>
          <AdminTabs
            onRefresh={refresh}
            maximized={maximized}
            onToggleMaximize={() => setMaximized((value) => !value)}
          />
          <main
            id="main-content"
            className="dashboard-content"
            tabIndex={-1}
            data-navigation-pending={pending}
            data-page-loading={prefs.pageLoading}
            data-scroll-layout={
              page === "users" || page === "permissions" || page === "menus" ? "table" : "page"
            }
          >
            <RouteFeedback pending={pending} navigationKey={navigationKey} />
            <AdminPageContent
              allowed={can(required)}
              can={can}
              label={location.label}
              navigationKey={navigationKey}
              onReady={onReady}
              page={page}
              pageRef={pageRef}
              pending={pending}
            />
          </main>
        </div>
      </div>
    </ScreenLockBoundary>
  );
}

function useAdminShortcuts(enabled: boolean, toggleSidebar: () => void, refresh: () => void) {
  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (
        !enabled ||
        isScreenLocked() ||
        !event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.repeat
      )
        return;
      const target = event.target;
      if (
        target instanceof Element &&
        (target.closest("input,textarea,select,[contenteditable=true]") ||
          document.querySelector('[role="dialog"]'))
      )
        return;
      const actions: Record<string, () => void> = {
        KeyS: requestSettings,
        KeyL: requestScreenLock,
        KeyB: toggleSidebar,
        KeyR: refresh,
      };
      const action = actions[event.code];
      if (action) {
        event.preventDefault();
        action();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });
}

function AdminPageContent({
  allowed,
  can,
  label,
  navigationKey,
  onReady,
  page,
  pageRef,
  pending,
}: {
  allowed: boolean;
  can: (permission: string) => boolean;
  label: string;
  navigationKey: string;
  onReady: (key: string) => void;
  page: AdminPageID;
  pageRef: RefObject<HTMLDivElement | null>;
  pending: boolean;
}) {
  return !allowed ? (
    <Modal.Backdrop isOpen>
      <Modal.Container>
        <Modal.Dialog>
          <Modal.Header>
            <Modal.Heading>访问受限</Modal.Heading>
          </Modal.Header>
          <Modal.Body>当前管理员没有此页面的访问权限，请联系超级管理员。</Modal.Body>
          <Modal.Footer>
            <Button
              onPress={() => {
                const first = ["overview", "users", "permissions", "menus", "model-services"].find(
                  can,
                );
                if (first) window.location.hash = first;
                else window.location.assign("/login");
              }}
            >
              返回
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  ) : (
    <Suspense fallback={<PageSkeleton title={label} />}>
      <div
        key={navigationKey}
        ref={pageRef}
        data-navigation-key={navigationKey}
        data-motion-page="true"
        className="page-enter"
        data-page-ready={!pending}
      >
        <PageReady navigationKey={navigationKey} onReady={onReady} />
        {page === "overview" && <Dashboard />}
        {page === "users" && <AdministratorAccess kind="users" />}
        {page === "permissions" && <AdministratorAccess kind="roles" />}
        {page === "menus" && <MenuManagement />}
        {page === "model-services" && <ModelServices section="providers" />}
        {page === "model-catalog" && <ModelServices section="catalog" />}
        {page === "model-channels" && <ModelServices section="channels" />}
        {page === "model-routes" && <ModelServices section="routes" />}
      </div>
    </Suspense>
  );
}
