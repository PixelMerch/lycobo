import { describe, expect, it } from "vitest";
import { publicSiteOrigin, publicSiteUrl } from "./public-site-url";

describe("公开官网地址", () => {
  it("生产环境默认指向 lycobo.com", () => {
    expect(publicSiteOrigin({ DEV: false })).toBe("https://lycobo.com");
    expect(publicSiteUrl("en", "", { DEV: false })).toBe("https://lycobo.com/en");
    expect(publicSiteUrl("zh-CN", "#pricing", { DEV: false })).toBe(
      "https://lycobo.com/zh-CN#pricing",
    );
    expect(publicSiteUrl("en", "faq", { DEV: false })).toBe("https://lycobo.com/en/faq");
  });

  it("开发环境沿用当前主机并指向 8081 端口", () => {
    expect(
      publicSiteUrl("en", "", { DEV: true }, { protocol: "http:", hostname: "localhost" }),
    ).toBe("http://localhost:8081/en");
    expect(
      publicSiteUrl(
        "zh-CN",
        "#questions",
        { DEV: true },
        { protocol: "http:", hostname: "127.0.0.1" },
      ),
    ).toBe("http://127.0.0.1:8081/zh-CN#questions");
  });

  it("优先使用显式配置的公开官网源地址", () => {
    expect(
      publicSiteUrl("en", "#pricing", {
        DEV: true,
        VITE_PUBLIC_SITE_ORIGIN: "https://preview.lycobo.com/",
      }),
    ).toBe("https://preview.lycobo.com/en#pricing");
  });
});
