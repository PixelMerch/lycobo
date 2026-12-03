import { defineMessages } from "./message-catalog";
import { siteFeatureLabels, siteFooterMessages } from "./site-footer";

/** 公共顶栏共用的纯字标、语言选项和工作台工具路径。 */
export const siteHeaderBrand = {
  src: "/brand/lycobo-header-wordmark.svg",
  width: 88,
  height: 22,
} as const;
export const siteHeaderLanguageNames = { "zh-CN": "简体中文", en: "English" } as const;
export const siteHeaderLanguageShortNames = { "zh-CN": "中文", en: "EN" } as const;
export const siteToolPaths = {
  create: "/dashboard/commerce/create",
  textile: "/dashboard/commerce/textile-set",
  variation: "/dashboard/commerce/smart-variation",
  replica: "/dashboard/commerce/replica",
} as const;

/** 官网和灵感库共用的导航标题与辅助文案。 */
export const siteHeaderMessages = defineMessages({
  "zh-CN": {
    tools: "商品图片",
    textile: "家纺裂变",
    textileSet: "家纺套图",
    styleMatch: "复制爆款",
    inspiration: "灵感库",
    guide: "创作指南",
    language: "语言",
    navigation: "主导航",
    menu: "打开导航",
    skip: "跳到正文",
    workspace: "进入工作台",
  },
  en: {
    tools: "Product Images",
    textile: "Textile Variations",
    textileSet: "Home Textile Image Set",
    styleMatch: "Style Match",
    inspiration: "Inspiration",
    guide: "Creation guide",
    language: "Language",
    navigation: "Main navigation",
    menu: "Open navigation",
    skip: "Skip to content",
    workspace: "Open workspace",
  },
});

/** 按首页顺序生成两组工具菜单与公开导航链接。 */
export function siteHeaderNavigation(locale: keyof typeof siteHeaderMessages) {
  const t = siteHeaderMessages[locale];
  const labels = siteFeatureLabels[locale];
  const footer = siteFooterMessages[locale];
  return {
    groups: [
      {
        label: t.tools,
        links: [
          { tool: "create", icon: "camera", label: labels["product-main-image"] },
          { tool: "variation", icon: "wand", label: labels["product-image-set"] },
          { tool: "replica", icon: "copy", label: t.styleMatch },
        ],
      },
      {
        label: t.textile,
        links: [{ tool: "textile", icon: "layout-collage", label: t.textileSet }],
      },
    ],
    resources: [
      { path: "#pricing", label: footer.pricing },
      { path: "#questions", label: footer.faq },
    ],
  } as const;
}
