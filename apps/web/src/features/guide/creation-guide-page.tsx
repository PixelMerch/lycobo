import { useEffect } from "react";
import { useLocale } from "../../i18n/locale-store";
import { publicSiteUrl } from "../../lib/public-site-url";

/** 兼容旧工作台指南地址，保留查询参数及已分享的章节定位。 */
export function CreationGuidePage() {
  const locale = useLocale();
  useEffect(() => {
    window.location.replace(
      publicSiteUrl(locale, "creation-guide") + location.search + location.hash,
    );
  }, [locale]);
  return null;
}
