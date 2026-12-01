import { Button, Disclosure, Link, Tooltip } from "@heroui/react";
import { IconHexagonLetterL } from "@tabler/icons-react";
import { type MenuEntry, useNavigation } from "../features/administrators/menu-client";
import { usePermission } from "../features/auth/session";
import { expandModelNavigation } from "../features/model-services/pages";
import { useTranslate } from "../features/theme/preferences";
import { menuIcon } from "./menu-icons";
import { UiIcon } from "./ui-icon";
import { useAdminPage } from "./use-admin-page";

/** 渲染管理员有权访问的菜单。 */
export function AdminNavigation({
  collapsed = false,
  horizontal = false,
  onNavigate,
}: {
  collapsed?: boolean;
  horizontal?: boolean;
  onNavigate?: () => void;
}) {
  const navigation = useNavigation();
  const can = usePermission();
  const page = useAdminPage();
  const entries = expandModelNavigation(navigation.data?.entries ?? []);
  function visibleMenus(parentId: string | null): MenuEntry[] {
    return entries
      .filter((entry) => entry.parent_id === parentId && entry.visible)
      .flatMap((entry) => (entry.type === "directory" ? visibleMenus(entry.id) : menuEntry(entry)));
  }
  const roots =
    collapsed || horizontal ? visibleMenus(null) : entries.filter((entry) => !entry.parent_id);
  return (
    <nav aria-label="后台导航" className="admin-navigation">
      {navigation.isError ? (
        <Button variant="ghost" onPress={() => void navigation.refetch()}>
          重新加载菜单
        </Button>
      ) : (
        roots.map((row) => (
          <NavigationBranch
            key={row.id}
            row={row}
            entries={entries}
            collapsed={collapsed}
            active={page}
            can={can}
            onNavigate={onNavigate}
          />
        ))
      )}
      {navigation.isPending && (
        <span className="sr-only" role="status">
          正在加载导航
        </span>
      )}
    </nav>
  );
}
function NavigationBranch({
  row,
  entries,
  collapsed,
  active,
  can,
  onNavigate,
}: {
  row: MenuEntry;
  entries: MenuEntry[];
  collapsed: boolean;
  active: string;
  can: (key: string) => boolean;
  onNavigate: (() => void) | undefined;
}) {
  const t = useTranslate();
  if (!row.visible || row.type === "button") return null;
  const icon = menuIcon(row.icon);
  if (row.type === "directory")
    return (
      <Disclosure className="nav-directory" defaultExpanded>
        <Disclosure.Heading>
          <Button slot="trigger" variant="ghost" className="nav-item nav-directory-trigger">
            <UiIcon icon={icon} />
            <span>{t(row.title)}</span>
            <Disclosure.Indicator />
          </Button>
        </Disclosure.Heading>
        <Disclosure.Content>
          <Disclosure.Body className="nav-children">
            {entries
              .filter((e) => e.parent_id === row.id)
              .map((child) => (
                <NavigationBranch
                  key={child.id}
                  row={child}
                  entries={entries}
                  collapsed={collapsed}
                  active={active}
                  can={can}
                  onNavigate={onNavigate}
                />
              ))}
          </Disclosure.Body>
        </Disclosure.Content>
      </Disclosure>
    );
  if (!can(row.permission)) return null;
  const href = row.page_id === "system" ? "#service-status" : `#${row.page_id}`;
  return (
    <Tooltip isDisabled={!collapsed} delay={180} closeDelay={0}>
      <Link
        href={href}
        onPress={() => onNavigate?.()}
        className="nav-item"
        aria-label={t(row.title)}
        aria-current={active === row.page_id ? "page" : false}
      >
        <UiIcon icon={icon} />
        <span className="nav-label">{t(row.title)}</span>
      </Link>
      <Tooltip.Content placement="right">{t(row.title)}</Tooltip.Content>
    </Tooltip>
  );
}

/** 显示后台标识和首页入口。 */
export function AdminBrand() {
  const t = useTranslate();
  return (
    <div className="admin-brand">
      <span className="brand-symbol">
        <UiIcon icon={IconHexagonLetterL} size={22} />
      </span>
      <div className="brand-copy">
        <strong>lycobo</strong>
        <span>{t("管理后台")}</span>
      </div>
    </div>
  );
}

/** 承载桌面后台侧栏和导航。 */
export function AdminSidebar({ collapsed }: { collapsed: boolean }) {
  return (
    <aside className="admin-sidebar" aria-label="管理侧边栏">
      <AdminBrand />
      <AdminNavigation collapsed={collapsed} />
    </aside>
  );
}

function menuEntry<T extends { type: string }>(entry: T) {
  return entry.type === "menu" ? [entry] : [];
}
