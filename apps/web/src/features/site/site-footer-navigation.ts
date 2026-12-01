import { shellMessages } from "../../app/shell-messages";
import type { Locale } from "../../i18n/locale";
import {
  dashboardAssetsPath,
  dashboardPath,
  dashboardToolPaths,
  freeCanvasPath,
} from "../../lib/dashboard-paths";
import { publicSiteUrl } from "../../lib/public-site-url";
import { inspirationLibraryPath } from "../inspiration/inspiration-path";
import { legalPaths } from "../legal/legal-document";
import { workspaceToolMessages } from "../workspace/workspace-tool-messages";
import { siteFooterMessages } from "./site-footer-messages";

const toolIds = ["create", "variation", "textile", "replica"] as const;

export type SiteFooterLink = { label: string; path: string } | { label: string; href: string };

/** 灵感库、创作指南和协议页使用同一组双语页脚入口，价格与 FAQ 指向公开官网。 */
export function siteFooterGroups(locale: Locale): { title: string; links: SiteFooterLink[] }[] {
  const t = siteFooterMessages[locale];
  const shell = shellMessages[locale];
  const { tools } = workspaceToolMessages[locale];
  return [
    {
      title: t.tools,
      links: toolIds.map((id) => ({ path: dashboardToolPaths[id], label: tools[id].name })),
    },
    {
      title: t.workspace,
      links: [
        { path: dashboardPath, label: shell.workspace },
        { path: freeCanvasPath, label: shell.freeCanvas },
        { path: dashboardAssetsPath, label: shell.assets },
      ],
    },
    {
      title: t.resources,
      links: [
        { path: inspirationLibraryPath, label: shell.inspiration },
        { href: publicSiteUrl(locale, "#pricing"), label: shell.pricing },
        { href: publicSiteUrl(locale, "#questions"), label: t.faq },
      ],
    },
    {
      title: t.policies,
      links: [
        { path: legalPaths.terms, label: t.terms },
        { path: legalPaths.privacy, label: t.privacy },
        { path: legalPaths.refunds, label: t.refunds },
      ],
    },
  ];
}
