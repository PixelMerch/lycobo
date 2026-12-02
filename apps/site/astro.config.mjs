import { defineConfig } from "astro/config";
import { meshyReplay } from "./meshy-replay.mjs";

const workspaceProxyTarget = process.env.DEV_SITE_WORKSPACE_PROXY ?? "http://127.0.0.1:5173";
const workspaceRoutePattern =
  /^\/(?:(?:en|zh-CN)\/)?(?:dashboard|commerce|workspace|login|history|canvas|projects|templates|library|chatdraw|design|video|inspiration|free-canvas|docs|checkout\/(?:buy|return)|assets(?=\/?$))(?:\/|$)/;

/** 开发态镜像生产分流：在官网端口访问工作台路径时 307 跳转到本地工作台。 */
function workspaceDevRedirect() {
  return {
    name: "lycobo-workspace-dev-redirect",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.method !== "GET" && req.method !== "HEAD") return next();
        const url = new URL(req.url ?? "/", "http://localhost");
        if (!workspaceRoutePattern.test(url.pathname)) return next();
        const host = (req.headers.host ?? "localhost").split(":")[0] || "localhost";
        res.writeHead(307, {
          Location: `http://${host}:5173${url.pathname}${url.search}`,
          "Cache-Control": "no-store",
        });
        res.end();
      });
    },
  };
}

export default defineConfig({
  site: "https://lycobo.com",
  output: "static",
  trailingSlash: "never",
  build: { format: "file" },
  devToolbar: { enabled: false },
  vite: {
    plugins: [meshyReplay(), workspaceDevRedirect()],
    ssr: { noExternal: ["@lycoboai/contracts", "@lycoboai/site-content"] },
    server: {
      proxy: {
        "/brand/": { target: workspaceProxyTarget, changeOrigin: false },
        "/api/": { target: workspaceProxyTarget, changeOrigin: false, ws: true },
        "/images/": { target: workspaceProxyTarget, changeOrigin: false },
        "/integrations/": { target: workspaceProxyTarget, changeOrigin: false },
      },
      watch: { usePolling: process.env.DEV_USE_POLLING === "true" },
      strictPort: true,
    },
  },
});
