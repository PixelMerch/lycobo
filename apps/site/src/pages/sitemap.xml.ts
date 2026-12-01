import type { APIRoute } from "astro";
import { locales, pageSlugs, sitePath } from "../site-pages";

/** 构建只包含可索引官网页面的站点地图，与页面规范网址一致。 */
export const GET: APIRoute = ({ site }) => {
  const paths = locales.flatMap((locale) =>
    [undefined, ...pageSlugs].map((slug) => sitePath(locale, slug)),
  );
  const entries = paths.map((path) => `<url><loc>${new URL(path, site)}</loc></url>`).join("");
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</urlset>`,
    {
      headers: { "Content-Type": "application/xml; charset=utf-8" },
    },
  );
};
