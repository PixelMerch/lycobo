import { Button, Link, Popover } from "@heroui/react";
import { siteHeaderBrand, siteHeaderMessages } from "@lycoboai/site-content";
import { IconMenu2 } from "@tabler/icons-react";
import { useState } from "react";
import { RouteLink } from "../components/router-link";
import { UiIcon } from "../components/ui-icon";
import type { useEnterpriseSession } from "../features/auth/auth-client";
import { useLocale } from "../i18n/locale-store";
import { useMessages } from "../i18n/messages";
import { dashboardPath } from "../lib/dashboard-paths";
import { publicSiteUrl } from "../lib/public-site-url";
import { PublicSiteNavigation } from "./public-site-navigation";
import { shellMessages } from "./shell-messages";
import { SiteHeaderControls } from "./site-header-controls";
import "@lycoboai/site-content/site-header.css";
import "./public-site-header.css";

/** 公开页共用官网顶栏，账号控件继续使用工作台的会话与菜单。 */
export function PublicSiteHeader({
  account,
  accountPending,
  showStartCreating,
  inspiration,
}: {
  account: ReturnType<typeof useEnterpriseSession>["data"];
  accountPending: boolean;
  showStartCreating: boolean;
  inspiration: boolean;
}) {
  const t = useMessages(siteHeaderMessages);
  const shell = useMessages(shellMessages);
  const locale = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState<HTMLDivElement | null>(null);

  return (
    <>
      <Link className="home-skip" href="#main-content">
        {t.skip}
      </Link>
      <header
        className="site-header home-header public-site-header"
        data-dark=""
        data-header-glass={inspiration ? "" : undefined}
        data-signed-in={!!account || undefined}
        data-reading={!inspiration || undefined}
      >
        <Link href={publicSiteUrl(locale)} className="home-brand" aria-label={shell.home}>
          <img className="wordmark" {...siteHeaderBrand} alt="Lycobo" />
        </Link>
        <PublicSiteNavigation />
        <div className="home-header-actions">
          <SiteHeaderControls account={account} accountPending={accountPending} publicMenus />
          {showStartCreating && (
            <RouteLink to={dashboardPath} className="home-header-start public-site-start">
              {inspiration ? t.workspace : shell.startCreating}
            </RouteLink>
          )}
          <div ref={setMenuAnchor} className="home-mobile-menu">
            <Popover isOpen={menuOpen} onOpenChange={setMenuOpen}>
              <Button
                className="home-header-control mobile-menu"
                variant="ghost"
                isIconOnly
                aria-label={t.menu}
              >
                <UiIcon icon={IconMenu2} size="navigation" />
              </Button>
              <Popover.Content
                {...(menuAnchor ? { UNSTABLE_portalContainer: menuAnchor } : {})}
                className="home-header-panel public-site-mobile-panel"
                placement="bottom end"
                offset={8}
                containerPadding={12}
              >
                <Popover.Dialog aria-label={t.navigation}>
                  <PublicSiteNavigation onNavigate={() => setMenuOpen(false)} />
                </Popover.Dialog>
              </Popover.Content>
            </Popover>
          </div>
        </div>
      </header>
    </>
  );
}
