import { Button, Drawer, Link } from "@heroui/react";
import {
  IconBrush,
  IconFolderSparkle,
  IconMenu2,
  IconSmartHome,
  IconSpaces,
  IconX,
} from "@tabler/icons-react";
import { useState } from "react";
import { Navigate, Outlet } from "react-router";
import { RouteLink } from "../components/router-link";
import { UiIcon } from "../components/ui-icon";
import { AccountOverlayHost } from "../features/account/account-overlays";
import { AccountMenu, HeaderLogin } from "../features/account/menu/account-menu";
import { HeaderBenefits } from "../features/account/menu/header-benefits";
import { AccountMessages } from "../features/account/notifications/account-messages";
import { AssetLibraryHost } from "../features/assets/asset-library-host";
import { useOpenAssetLibrary } from "../features/assets/asset-library-store";
import { useEnterpriseSession } from "../features/auth/auth-client";
import { loginHref } from "../features/auth/login-navigation";
import { commerceTools } from "../features/commerce/commerce-tools";
import { useImageEvents } from "../features/generation/use-image-events";
import { creationGuidePath } from "../features/guide/creation-guide-path";
import { inspirationLibraryPath } from "../features/inspiration/inspiration-path";
import { legalPaths } from "../features/legal/legal-document";
import { workspaceToolMessages } from "../features/workspace/workspace-tool-messages";
import { toolIcons } from "../features/workspace/workspace-tool-symbol";
import { useLocale } from "../i18n/locale-store";
import { useMessages } from "../i18n/messages";
import { useAppLocation } from "../i18n/use-localized-navigation";
import { dashboardPath, freeCanvasPath, isDashboardPath } from "../lib/dashboard-paths";
import { publicSiteUrl } from "../lib/public-site-url";
import { CommerceNavMenu } from "./commerce-nav-menu";
import { LanguageMenu } from "./language-menu";
import { PageLoading } from "./page-loading";
import { PublicSiteHeader } from "./public-site-header";
import { shellMessages } from "./shell-messages";
import {
  HeaderAccountSkeleton,
  SiteHeaderControls,
  WorkspaceHeaderLink,
} from "./site-header-controls";
import { useWindowScrolled } from "./use-window-scrolled";
import "../styles/brand.css";

// 灵感库、创作指南和协议政策页公开访问，业务工具需要登录。
const publicPaths = new Set<string>([
  inspirationLibraryPath,
  creationGuidePath,
  legalPaths.terms,
  legalPaths.privacy,
  legalPaths.refunds,
]);

const studioLogo = { src: "/brand/lycobo-landing.svg", width: 120, height: 35 };

/** 按页面组合导航和业务区域，未登录时转往独立登录页面。 */
export function StudioShell() {
  const location = useAppLocation();
  const { pathname } = location;
  const t = useMessages(shellMessages);
  const locale = useLocale();
  const workspace = isDashboardPath(pathname);
  const publicNavigation = publicPaths.has(pathname);
  const session = useEnterpriseSession();
  const signedIn = !!session.data;
  const routeNeedsLogin = !publicNavigation && !signedIn;
  if (routeNeedsLogin)
    return (
      <>
        <PageLoading />
        {!session.isPending && (
          <Navigate
            to={loginHref(`${location.pathnameWithLocale}${location.search}${location.hash}`)}
            replace
          />
        )}
      </>
    );
  return (
    <div
      className="studio-app"
      data-workspace-site-header={workspace || undefined}
      data-public-site-header={publicNavigation || undefined}
    >
      {workspace && (
        <header className="workspace-site-header">
          <Link href={publicSiteUrl(locale)} className="workspace-site-brand" aria-label={t.home}>
            <img src="/brand/lycobo-header-wordmark.svg" width={88} height={22} alt="Lycobo" />
          </Link>
          <SiteHeaderControls account={session.data} showWorkspaceLink={false} />
        </header>
      )}
      {publicNavigation && (
        <PublicSiteHeader
          account={session.data}
          accountPending={session.isPending}
          showStartCreating={!session.isPending && !signedIn}
          inspiration={pathname === inspirationLibraryPath}
        />
      )}
      {!publicNavigation && !workspace && (
        <StudioHeader account={session.data} accountPending={session.isPending} />
      )}
      <main
        className="main-content"
        id={publicNavigation ? "main-content" : undefined}
        tabIndex={publicNavigation ? -1 : undefined}
      >
        <Outlet />
      </main>
      <RealtimeEvents />
      {signedIn && <AccountOverlayHost />}
      {signedIn && <AssetLibraryHost />}
    </div>
  );
}

/** 常规页面沿用站内导航和账户入口。 */
function StudioHeader({
  account,
  accountPending,
}: {
  account: ReturnType<typeof useEnterpriseSession>["data"];
  accountPending: boolean;
}) {
  const scrolled = useWindowScrolled();
  const [menuOpen, setMenuOpen] = useState(false);
  const locale = useLocale();
  const t = useMessages(shellMessages);
  return (
    <header className="topbar" data-scrolled={scrolled || undefined}>
      <Drawer isOpen={menuOpen} onOpenChange={setMenuOpen}>
        <Drawer.Trigger className="mobile-menu icon-button" aria-label={t.openNavigation}>
          <UiIcon icon={IconMenu2} size="navigation" />
        </Drawer.Trigger>
        <Drawer.Backdrop>
          <Drawer.Content placement="left">
            <Drawer.Dialog className="mobile-nav">
              <Drawer.Header>
                <Drawer.Heading>
                  <img className="lycobo-logo" alt="Lycobo" {...studioLogo} />
                </Drawer.Heading>
                <Drawer.CloseTrigger aria-label={t.closeNavigation}>
                  <UiIcon icon={IconX} size="action" />
                </Drawer.CloseTrigger>
              </Drawer.Header>
              <Drawer.Body>
                <DrawerNavigation onNavigate={() => setMenuOpen(false)} />
              </Drawer.Body>
              {account && (
                <Drawer.Footer className="mobile-nav-account">
                  <AccountMenu onNavigate={() => setMenuOpen(false)} />
                </Drawer.Footer>
              )}
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      </Drawer>
      <Link href={publicSiteUrl(locale)} className="brand">
        <img className="lycobo-logo" alt="Lycobo" {...studioLogo} />
      </Link>
      <HeaderNavigation />
      <HeaderActions account={account} accountPending={accountPending} />
    </header>
  );
}

/** 站内常规页面的主导航。 */
function HeaderNavigation() {
  const t = useMessages(shellMessages);
  const locale = useLocale();
  return (
    <nav className="topbar-nav" aria-label={t.mainNavigation}>
      <Link href={publicSiteUrl(locale)} className="nav-row">
        {t.home}
      </Link>
      <CommerceNavMenu homeGlass={false} />
      <RouteLink nav to={freeCanvasPath} className="nav-row">
        {t.freeCanvas}
      </RouteLink>
    </nav>
  );
}

/** 常规页面的工作区、语言和账户入口。 */
function HeaderActions({
  account,
  accountPending,
}: {
  account: ReturnType<typeof useEnterpriseSession>["data"];
  accountPending: boolean;
}) {
  return (
    <div className="header-actions">
      <div className="header-news" data-signed-in={!!account}>
        <AccountMessages signedIn={!!account} showTrigger={!!account} />
      </div>
      <LanguageMenu account={account} />
      {account ? (
        <>
          <WorkspaceHeaderLink />
          <HeaderBenefits />
          <AccountMenu variant="header" />
        </>
      ) : null}
      {!account && (accountPending ? <HeaderAccountSkeleton /> : <HeaderLogin />)}
    </div>
  );
}

function RealtimeEvents() {
  useImageEvents();
  return null;
}

/** 常规页面的手机导航抽屉。 */
function DrawerNavigation({ onNavigate }: { onNavigate: () => void }) {
  const t = useMessages(shellMessages);
  const locale = useLocale();
  const toolText = useMessages(workspaceToolMessages);
  const openLibrary = useOpenAssetLibrary();
  return (
    <nav aria-label={t.mainNavigation}>
      <Link href={publicSiteUrl(locale)} className="nav-row" onClick={onNavigate}>
        <UiIcon icon={IconSmartHome} size="default" />
        <span className="nav-label">{t.home}</span>
      </Link>
      <RouteLink to={dashboardPath} className="nav-row" onClick={onNavigate}>
        <UiIcon icon={IconSpaces} size="default" />
        <span className="nav-label">{t.workspace}</span>
      </RouteLink>
      <p className="nav-group-label">{t.commerce}</p>
      {commerceTools.map((tool) => (
        <RouteLink key={tool.id} to={tool.href} className="nav-row" onClick={onNavigate}>
          <UiIcon icon={toolIcons[tool.id]} size="default" />
          <span className="nav-label">
            {tool.id === "replica" ? t.replica : toolText.tools[tool.id].name}
          </span>
        </RouteLink>
      ))}
      <RouteLink to={freeCanvasPath} className="nav-row" onClick={onNavigate}>
        <UiIcon icon={IconBrush} size="default" />
        <span className="nav-label">{t.freeCanvas}</span>
      </RouteLink>
      <Button
        variant="ghost"
        className="nav-row"
        onPress={() => {
          onNavigate();
          openLibrary();
        }}
      >
        <UiIcon icon={IconFolderSparkle} size="default" />
        <span className="nav-label">{t.assets}</span>
      </Button>
    </nav>
  );
}
