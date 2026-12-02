import type { Locale } from "../i18n/locale";

const productionSiteOrigin = "https://lycobo.com";
const localSitePort = "8081";

/** 解析公开官网（apps/site）的访问源；开发环境跟随当前主机并指向本地 Astro 端口。 */
export function publicSiteOrigin(
  env: { DEV?: boolean; VITE_PUBLIC_SITE_ORIGIN?: string } = import.meta.env,
  location?: Pick<Location, "protocol" | "hostname">,
): string {
  const configured = env.VITE_PUBLIC_SITE_ORIGIN?.trim();
  if (configured) return configured.replace(/\/+$/, "");
  if (env.DEV) {
    const active = location ?? (typeof window === "undefined" ? undefined : window.location);
    const protocol = active?.protocol === "https:" ? "https:" : "http:";
    const hostname = active?.hostname || "localhost";
    return `${protocol}//${hostname}:${localSitePort}`;
  }
  return productionSiteOrigin;
}

/** 生成指向公开官网对应语言页面或锚点的完整地址。 */
export function publicSiteUrl(
  locale: Locale,
  path = "",
  env?: { DEV?: boolean; VITE_PUBLIC_SITE_ORIGIN?: string },
  location?: Pick<Location, "protocol" | "hostname">,
): string {
  const suffix = path && !path.startsWith("/") && !path.startsWith("#") ? `/${path}` : path;
  return `${publicSiteOrigin(env, location)}/${locale}${suffix}`;
}
