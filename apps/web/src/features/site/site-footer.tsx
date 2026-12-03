import { Link } from "@heroui/react";
import {
  siteFooterBrand,
  siteFooterGroups,
  siteFooterMessages,
  siteSupportEmail,
} from "@lycoboai/site-content";
import { animate, scroll } from "motion";
import { useEffect, useRef } from "react";
import { RouteLink } from "../../components/router-link";
import { useLocale } from "../../i18n/locale-store";
import { useMessages } from "../../i18n/messages";
import { dashboardPath } from "../../lib/dashboard-paths";
import { publicSiteUrl } from "../../lib/public-site-url";
import "@lycoboai/site-content/site-footer.css";

/** 灵感库和公开阅读页沿用官网页脚，官网链接保留当前语言。 */
export function SiteFooter() {
  const locale = useLocale();
  const t = useMessages(siteFooterMessages);
  const wordmark = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const image = wordmark.current;
    if (!image || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    return scroll(animate(image, { y: ["45%", "0%"], opacity: [0.04, 0.16] }, { ease: "linear" }), {
      target: image,
      offset: ["start end", "end end"],
    });
  }, []);

  return (
    <footer className="site-footer home-footer">
      <div className="home-footer-inner">
        <div className="home-footer-top">
          <div className="home-footer-brand">
            <Link className="home-footer-logo" href={publicSiteUrl(locale)}>
              <img {...siteFooterBrand.logo} alt="Lycobo" loading="lazy" />
            </Link>
            <p>{t.description}</p>
            <RouteLink className="home-footer-start" to={dashboardPath}>
              {t.start}
            </RouteLink>
          </div>
          {siteFooterGroups(locale).map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <h2>{title}</h2>
              {links.map(({ path, label }) => (
                <Link key={path} href={publicSiteUrl(locale, path)}>
                  {label}
                </Link>
              ))}
            </nav>
          ))}
        </div>
        <div className="home-footer-bottom">
          <p>{t.copyright(new Date().getFullYear())}</p>
          <Link className="home-footer-contact" href={`mailto:${siteSupportEmail}`}>
            {siteSupportEmail}
          </Link>
        </div>
      </div>
      <div className="home-footer-mark" aria-hidden="true">
        <img ref={wordmark} {...siteFooterBrand.wordmark} alt="" loading="lazy" />
      </div>
    </footer>
  );
}
