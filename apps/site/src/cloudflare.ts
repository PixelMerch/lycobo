type FetchBinding = { fetch(request: Request): Promise<Response> };
type SiteEnv = {
  ASSETS: FetchBinding;
  WORKSPACE: FetchBinding;
};

const workspaceOrigin = "https://app.lycobo.com";
const legacyWorkspacePath =
  /^\/(?:(?:en|zh-CN)\/)?(?:dashboard|commerce|workspace|login|history|canvas|projects|templates|library|chatdraw|design|video|checkout\/buy|inspiration|free-canvas|docs|assets(?=\/?$))(?:\/|$)/;
const workspaceResources =
  /^\/(?:api|images|brand|fonts|integrations|auth|studio|assets)\/|^\/release\.json$/;
const checkoutReturn = /^\/(?:(?:en|zh-CN)\/)?checkout\/return\/?$/;

/** 主域公开资产、旧工作台深链和原始机器接口在边缘分流。 */
export default {
  fetch(request: Request, env: SiteEnv) {
    const { pathname, search } = new URL(request.url);
    if (workspaceResources.test(pathname) || checkoutReturn.test(pathname)) {
      // 保留原请求的域名、方法、凭证与请求体，旧回调和 MCP 无需改地址。
      return env.WORKSPACE.fetch(request);
    }
    if (
      (request.method === "GET" || request.method === "HEAD") &&
      legacyWorkspacePath.test(pathname)
    ) {
      const target = new URL(workspaceOrigin);
      target.pathname = pathname;
      target.search = search;
      return new Response(null, {
        status: 307,
        headers: { Location: target.href, "Cache-Control": "no-store" },
      });
    }
    return env.ASSETS.fetch(request);
  },
};
