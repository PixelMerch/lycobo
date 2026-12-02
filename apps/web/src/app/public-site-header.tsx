import { Drawer, Link } from "@heroui/react";
import { IconMenu2, IconX } from "@tabler/icons-react";
import { useState } from "react";
import { RouteLink } from "../components/router-link";
import { UiIcon } from "../components/ui-icon";
import { AccountMenu } from "../features/account/menu/account-menu";
import type { useEnterpriseSession } from "../features/auth/auth-client";
import { useLocale } from "../i18n/locale-store";
import { useMessages } from "../i18n/messages";
import { dashboardPath } from "../lib/dashboard-paths";
import { publicSiteUrl } from "../lib/public-site-url";
import { PublicSiteNavigation } from "./public-site-navigation";
import { shellMessages } from "./shell-messages";
import { SiteHeaderControls } from "./site-header-controls";
import "./public-site-header.css";

/** 灵感库、创作指南与协议政策等公共页面共用的导航与账户顶栏。 */
export function PublicSiteHeader({
  account,
  accountPending,
  showStartCreating,
}: {
  account: ReturnType<typeof useEnterpriseSession>["data"];
  accountPending: boolean;
  showStartCreating: boolean;
}) {
  const t = useMessages(shellMessages);
  const locale = useLocale();
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = () => setMenuOpen(false);
  return (
    <header className="topbar public-site-header" data-signed-in={!!account || undefined}>
      <Link href={publicSiteUrl(locale)} className="public-site-brand" aria-label={t.home}>
        <span className="public-site-brand-art" aria-hidden="true">
          <img className="public-site-wordmark" src="/brand/lycobo-landing.svg" alt="" />
        </span>
      </Link>
      <Drawer isOpen={menuOpen} onOpenChange={setMenuOpen}>
        <Drawer.Trigger className="mobile-menu icon-button" aria-label={t.openNavigation}>
          <UiIcon icon={IconMenu2} size="navigation" />
        </Drawer.Trigger>
        <Drawer.Backdrop>
          <Drawer.Content placement="left">
            <Drawer.Dialog className="mobile-nav">
              <Drawer.Header>
                <Drawer.Heading>
                  <img
                    className="lycobo-logo"
                    alt="Lycobo"
                    src="/brand/lycobo-landing.svg"
                    width={120}
                    height={35}
                  />
                </Drawer.Heading>
                <Drawer.CloseTrigger aria-label={t.closeNavigation}>
                  <UiIcon icon={IconX} size="action" />
                </Drawer.CloseTrigger>
              </Drawer.Header>
              <Drawer.Body>
                <PublicSiteNavigation onNavigate={closeMenu} />
              </Drawer.Body>
              {account && (
                <Drawer.Footer className="mobile-nav-account">
                  <AccountMenu onNavigate={closeMenu} />
                </Drawer.Footer>
              )}
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      </Drawer>
      <PublicSiteNavigation />
      <div className="public-site-actions">
        <SiteHeaderControls account={account} accountPending={accountPending} publicMenus />
        {showStartCreating && (
          <RouteLink to={dashboardPath} className="public-site-start">
            {t.startCreating}
          </RouteLink>
        )}
      </div>
    </header>
  );
}
