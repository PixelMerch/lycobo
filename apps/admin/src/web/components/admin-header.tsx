import { Avatar, Button, Drawer, Dropdown, Tooltip } from "@heroui/react";
import {
  IconChevronRight,
  IconLayoutSidebar,
  IconLogout,
  IconMaximize,
  IconMenu2,
  IconMinimize,
  IconRefresh,
  IconUser,
  IconX,
} from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { useAdminSession } from "../features/auth/session";
import { managementRequest } from "../features/model-services/client";
import { useTranslate } from "../features/theme/preferences";
import { AdminNavigation } from "./admin-navigation";
import { AdminSearch } from "./admin-search";
import { HeaderPreferences } from "./header-preferences";
import { UiIcon } from "./ui-icon";
import { useAdminLocation } from "./use-admin-page";

function FullscreenToggle() {
  const t = useTranslate();
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const label = t(isFullscreen ? "退出全屏" : "进入全屏");
  return (
    <Tooltip>
      <Button
        isIconOnly
        variant="ghost"
        className="header-icon-button"
        aria-label={label}
        onPress={() => {
          const action = document.fullscreenElement
            ? document.exitFullscreen()
            : document.documentElement.requestFullscreen();
          void action.catch(() => {
            /** 浏览器在缺少用户手势时可能拒绝全屏。 */
          });
        }}
      >
        <UiIcon icon={isFullscreen ? IconMinimize : IconMaximize} size={18} />
      </Button>
      <Tooltip.Content>{label}</Tooltip.Content>
    </Tooltip>
  );
}

/** 组合面包屑、搜索、显示偏好和账户操作。 */
export function AdminHeader({
  onRefresh,
  onToggleSidebar,
  collapsed,
}: {
  onRefresh: () => void;
  onToggleSidebar: () => void;
  collapsed: boolean;
}) {
  const t = useTranslate();
  const location = useAdminLocation();
  const session = useAdminSession();
  const [isOpen, setIsOpen] = useState(false);
  const account = session.data?.account;
  return (
    <header className="admin-header">
      <div className="header-inner">
        <div className="header-heading">
          <Tooltip delay={180} closeDelay={0}>
            <Button
              isIconOnly
              variant="ghost"
              className="desktop-menu-trigger header-icon-button"
              aria-label={collapsed ? "展开侧边栏" : "收起侧边栏"}
              aria-expanded={!collapsed}
              onPress={onToggleSidebar}
            >
              <UiIcon icon={IconLayoutSidebar} size={20} />
            </Button>
            <Tooltip.Content>{collapsed ? "展开侧边栏" : "收起侧边栏"}</Tooltip.Content>
          </Tooltip>
          <Drawer isOpen={isOpen} onOpenChange={setIsOpen}>
            <Button
              variant="ghost"
              isIconOnly
              className="mobile-menu-trigger header-icon-button"
              aria-label="打开导航菜单"
            >
              <UiIcon icon={IconMenu2} size={20} />
            </Button>
            <Drawer.Backdrop>
              <Drawer.Content placement="left" className="mobile-navigation-drawer">
                <Drawer.Dialog>
                  <Drawer.Header className="mobile-navigation-header">
                    <Drawer.Heading>lycobo 管理后台</Drawer.Heading>
                    <Button slot="close" isIconOnly variant="ghost" aria-label="关闭导航菜单">
                      <UiIcon icon={IconX} size={20} />
                    </Button>
                  </Drawer.Header>
                  <Drawer.Body>
                    <AdminNavigation onNavigate={() => setIsOpen(false)} />
                  </Drawer.Body>
                </Drawer.Dialog>
              </Drawer.Content>
            </Drawer.Backdrop>
          </Drawer>
          <nav className="header-breadcrumb" aria-label="当前位置">
            <span key={location.id} className="header-breadcrumb-content">
              <span className="header-crumb">
                <UiIcon icon={location.sectionIcon} size={18} />
                {t(location.section)}
              </span>
              <UiIcon icon={IconChevronRight} size={14} className="header-crumb-separator" />
              <strong className="header-crumb-current">
                <UiIcon icon={location.icon} size={18} />
                {t(location.label)}
              </strong>
            </span>
          </nav>
        </div>
        <div className="header-actions">
          <AdminSearch />
          <HeaderPreferences
            utilities={
              <>
                <Tooltip>
                  <Button
                    isIconOnly
                    variant="ghost"
                    className="header-icon-button header-refresh"
                    aria-label={t("刷新当前页面")}
                    onPress={onRefresh}
                  >
                    <UiIcon icon={IconRefresh} size={18} />
                  </Button>
                  <Tooltip.Content>{t("刷新当前页面")}</Tooltip.Content>
                </Tooltip>
                <span className="header-fullscreen">
                  <FullscreenToggle />
                </span>
              </>
            }
          />
          {account && (
            <Dropdown>
              <Dropdown.Trigger className="header-account" aria-label={account}>
                <Avatar className="header-avatar">
                  <Avatar.Fallback>{account.slice(0, 1)}</Avatar.Fallback>
                </Avatar>
              </Dropdown.Trigger>
              <Dropdown.Popover placement="bottom end">
                <Dropdown.Menu
                  onAction={async (key) => {
                    if (key !== "logout") return;
                    await managementRequest("admin-auth/logout", {});
                    window.location.replace("/login");
                  }}
                >
                  <Dropdown.Item id="account" isDisabled textValue={account}>
                    <UiIcon icon={IconUser} size={18} />
                    {account}
                  </Dropdown.Item>
                  <Dropdown.Item id="logout" textValue={t("退出登录")}>
                    <UiIcon icon={IconLogout} size={18} />
                    {t("退出登录")}
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown.Popover>
            </Dropdown>
          )}
        </div>
      </div>
    </header>
  );
}
