import { Disclosure, DisclosureGroup, Dropdown, Link } from "@heroui/react";
import { siteHeaderMessages, siteHeaderNavigation } from "@lycoboai/site-content";
import { IconChevronDown } from "@tabler/icons-react";
import { useState } from "react";
import { RouteLink } from "../components/router-link";
import { UiIcon } from "../components/ui-icon";
import { inspirationLibraryPath } from "../features/inspiration/inspiration-path";
import { toolIcons } from "../features/workspace/workspace-tool-symbol";
import { useLocale } from "../i18n/locale-store";
import { useMessages } from "../i18n/messages";
import { useAppNavigate } from "../i18n/use-localized-navigation";
import { dashboardToolPaths } from "../lib/dashboard-paths";
import { publicSiteUrl } from "../lib/public-site-url";
import { useHoverMenu } from "../lib/use-hover-menu";

type SiteToolGroup = ReturnType<typeof siteHeaderNavigation>["groups"][number];

/** 公共页按官网的分组和顺序显示工具，价格和问答链接保留当前语言。 */
export function PublicSiteNavigation({ onNavigate }: { onNavigate?: () => void }) {
  const t = useMessages(siteHeaderMessages);
  const locale = useLocale();
  const { groups, resources } = siteHeaderNavigation(locale);
  const linkEvents = onNavigate ? { onClick: onNavigate } : {};
  return (
    <nav
      className={
        onNavigate
          ? "home-mobile-nav public-site-mobile-nav"
          : "home-header-nav public-site-desktop-nav"
      }
      aria-label={t.navigation}
    >
      {onNavigate ? (
        <DisclosureGroup>
          {groups.map((group) => (
            <PublicMobileCategory key={group.label} group={group} onNavigate={onNavigate} />
          ))}
        </DisclosureGroup>
      ) : (
        groups.map((group) => <PublicCategoryMenu key={group.label} group={group} />)
      )}
      <RouteLink
        nav
        end
        to={inspirationLibraryPath}
        className="home-header-control"
        {...linkEvents}
      >
        {t.inspiration}
      </RouteLink>
      {resources.map(({ path, label }) => (
        <Link
          key={path}
          href={publicSiteUrl(locale, path)}
          className="home-header-control"
          {...linkEvents}
        >
          {label}
        </Link>
      ))}
      {onNavigate && (
        <Link
          className="home-header-control home-mobile-guide"
          href={publicSiteUrl(locale, "/creation-guide")}
          onClick={onNavigate}
        >
          {t.guide}
        </Link>
      )}
    </nav>
  );
}

// 下拉跟随吸顶按钮定位，键盘和点按由 HeroUI 管理。
function PublicCategoryMenu({ group }: { group: SiteToolGroup }) {
  const [anchor, setAnchor] = useState<HTMLDivElement | null>(null);
  const menu = useHoverMenu(100);
  const navigate = useAppNavigate();
  return (
    <div ref={setAnchor} className="public-site-category">
      <Dropdown isOpen={menu.isOpen} onOpenChange={menu.onOpenChange}>
        <Dropdown.Trigger
          ref={menu.triggerRef}
          className="home-header-control"
          onHoverStart={(event) => {
            if (event.pointerType === "mouse") menu.openOnHover();
          }}
          onHoverEnd={menu.closeSoon}
        >
          {group.label}
          <UiIcon icon={IconChevronDown} size="small" className="home-header-chevron" />
        </Dropdown.Trigger>
        <Dropdown.Popover
          ref={menu.popoverRef}
          {...(anchor ? { UNSTABLE_portalContainer: anchor } : {})}
          className="home-header-panel public-site-tool-popover"
          placement="bottom start"
          offset={4}
          containerPadding={12}
          isNonModal
          onPointerEnter={menu.cancelClose}
          onPointerLeave={menu.closeSoon}
        >
          <Dropdown.Menu
            aria-label={group.label}
            {...(menu.openedByHover ? { autoFocus: false } : {})}
            onAction={(key) => {
              const entry = group.links.find(({ tool }) => tool === key);
              if (!entry) return;
              menu.close();
              void navigate(dashboardToolPaths[entry.tool]);
            }}
          >
            {group.links.map(({ tool, label }) => (
              <Dropdown.Item
                key={tool}
                id={tool}
                textValue={label}
                className="home-header-menu-item"
              >
                <UiIcon icon={toolIcons[tool]} />
                {label}
              </Dropdown.Item>
            ))}
          </Dropdown.Menu>
        </Dropdown.Popover>
      </Dropdown>
    </div>
  );
}

// 窄屏保持官网的折叠菜单，工具条目仍是可独立聚焦的站内链接。
function PublicMobileCategory({
  group,
  onNavigate,
}: {
  group: SiteToolGroup;
  onNavigate: () => void;
}) {
  return (
    <Disclosure id={group.links[0].tool}>
      <Disclosure.Heading>
        <Disclosure.Trigger className="home-header-control">
          {group.label}
          <UiIcon icon={IconChevronDown} size="small" className="home-header-chevron" />
        </Disclosure.Trigger>
      </Disclosure.Heading>
      <Disclosure.Content>
        <Disclosure.Body className="home-header-links">
          {group.links.map(({ tool, label }) => (
            <RouteLink key={tool} to={dashboardToolPaths[tool]} onClick={onNavigate}>
              <UiIcon icon={toolIcons[tool]} />
              {label}
            </RouteLink>
          ))}
        </Disclosure.Body>
      </Disclosure.Content>
    </Disclosure>
  );
}
