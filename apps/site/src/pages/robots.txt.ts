import type { APIRoute } from "astro";

/** 声明主域官网允许抓取，并提供公开页面的站点地图。 */
export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\nSitemap: ${new URL("/sitemap.xml", site)}\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
