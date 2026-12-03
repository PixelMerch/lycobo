import { Link, Skeleton } from "@heroui/react";
import { siteHeaderMessages } from "@lycoboai/site-content";
import { IconBook, IconLayoutDashboard } from "@tabler/icons-react";
import { useState } from "react";
import { RouteLink } from "../components/router-link";
import { UiIcon } from "../components/ui-icon";
import { AccountMenu } from "../features/account/menu/account-menu";
import { HeaderBenefits } from "../features/account/menu/header-benefits";
import type { useEnterpriseSession } from "../features/auth/auth-client";
import { creationGuidePath } from "../features/guide/creation-guide-path";
import { useLocale } from "../i18n/locale-store";
import { useMessages } from "../i18n/messages";
import { dashboardPath } from "../lib/dashboard-paths";
import { publicSiteUrl } from "../lib/public-site-url";
import { LanguageMenu } from "./language-menu";
import { shellMessages } from "./shell-messages";
import "./site-header-controls.css";

const popoverOffset = 18;

/** 公共页与创作页共用顶栏控件，公共页的语言下拉沿用站点工具菜单的材质。 */
export function SiteHeaderControls({
  account,
  accountPending = false,
  showWorkspaceLink = true,
  publicMenus = false,
}: {
  account: ReturnType<typeof useEnterpriseSession>["data"];
  accountPending?: boolean;
  showWorkspaceLink?: boolean;
  publicMenus?: boolean;
}) {
  const t = useMessages(shellMessages);
  const locale = useLocale();
  const guide = siteHeaderMessages[locale].guide;
  const [languageAnchor, setLanguageAnchor] = useState<HTMLDivElement | null>(null);
  return (
    <div className="landing-header-controls">
      {publicMenus ? (
        <Link
          href={publicSiteUrl(locale, "/creation-guide")}
          className="header-creation-guide"
          aria-label={guide}
        >
          <UiIcon icon={IconBook} size="navigation" />
        </Link>
      ) : (
        <RouteLink
          to={creationGuidePath}
          className="header-creation-guide"
          aria-label={t.creationHelp}
        >
          <UiIcon icon={IconBook} size="navigation" />
        </RouteLink>
      )}
      <div ref={setLanguageAnchor} className="landing-language-control">
        <LanguageMenu
          account={account}
          portalContainer={languageAnchor ?? undefined}
          homeGlass={!publicMenus}
          popoverClassName={
            publicMenus
              ? "home-header-panel public-site-language-popover"
              : "landing-control-popover landing-language-popover"
          }
          hoverCloseDelay={100}
          popoverOffset={publicMenus ? 4 : popoverOffset}
        />
      </div>
      {accountPending && <HeaderAccountSkeleton />}
      {account && (
        <div className="landing-account-controls">
          {showWorkspaceLink && <WorkspaceHeaderLink />}
          <HeaderBenefits
            popoverClassName="landing-control-popover"
            popoverOffset={popoverOffset}
          />
          <AccountMenu
            variant="header"
            popoverClassName="landing-control-popover"
            popoverOffset={popoverOffset}
          />
        </div>
      )}
    </div>
  );
}

/** 会话确认期间保留顶栏账户区域的位置。 */
export function HeaderAccountSkeleton() {
  const t = useMessages(shellMessages);
  return (
    <div className="header-account-skeleton" role="status" aria-label={t.loadingAccount}>
      <Skeleton className="header-account-skeleton-controls" aria-hidden="true" />
      <Skeleton className="header-account-skeleton-avatar" aria-hidden="true" />
    </div>
  );
}

/** 登录后的顶栏入口，按当前语言打开工作区。 */
export function WorkspaceHeaderLink() {
  const t = useMessages(shellMessages);
  return (
    <RouteLink to={dashboardPath} className="header-workspace" aria-label={t.workspace}>
      <UiIcon icon={IconLayoutDashboard} size="navigation" />
      <span>{t.workspace}</span>
    </RouteLink>
  );
}
