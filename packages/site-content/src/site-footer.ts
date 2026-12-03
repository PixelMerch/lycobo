import { legalDocumentIds, legalPaths } from "./legal-document";
import { legalMessages } from "./legal-messages";
import { defineMessages } from "./message-catalog";

/** 官网与灵感库页脚共用的字标资源和固有尺寸。 */
export const siteFooterBrand = {
  logo: { src: "/brand/lycobo-landing.svg", width: 112, height: 33 },
  wordmark: { src: "/brand/lycobo-footer-wordmark.svg", width: 429, height: 108 },
} as const;

/** 工具介绍页和页脚共用的双语工具名称。 */
export const siteFeatureLabels = defineMessages({
  "zh-CN": {
    "product-main-image": "商品主图",
    "product-image-set": "商品套图",
    "style-match": "参考图风格匹配",
    "textile-variations": "家纺套图",
  },
  en: {
    "product-main-image": "Product Main Image",
    "product-image-set": "Product Image Set",
    "style-match": "Style Match",
    "textile-variations": "Textile Variations",
  },
});

/** 官网与灵感库公共页脚的说明、分组和按钮文案。 */
export const siteFooterMessages = defineMessages({
  "zh-CN": {
    description: "白底主图、场景图、细节特写，整套风格一致。",
    start: "开始创作",
    tools: "图片工具",
    resources: "资源",
    examples: "商品图片示例",
    pricing: "价格",
    faq: "FAQ",
    copyright: (year: number) => `© ${year} Lycobo. 保留所有权利。`,
  },
  en: {
    description: "Studio shots, lifestyle photos, and close-ups with a consistent look.",
    start: "Start creating",
    tools: "Product tools",
    resources: "Resources",
    examples: "Example product images",
    pricing: "Pricing",
    faq: "FAQ",
    copyright: (year: number) => `© ${year} Lycobo. All rights reserved.`,
  },
});

/** 返回相对于官网语言页的页脚入口，供静态站和工作台各自解析域名。 */
export function siteFooterGroups(locale: keyof typeof siteFooterMessages) {
  const messages = siteFooterMessages[locale];
  const legal = legalMessages[locale];
  return [
    {
      title: messages.tools,
      links: Object.entries(siteFeatureLabels[locale]).map(([slug, label]) => ({
        path: `/${slug}`,
        label,
      })),
    },
    {
      title: messages.resources,
      links: [
        { path: "#examples", label: messages.examples },
        { path: "#pricing", label: messages.pricing },
        { path: "#questions", label: messages.faq },
      ],
    },
    {
      title: legal.navigation,
      links: legalDocumentIds.map((id) => ({ path: legalPaths[id], label: legal.names[id] })),
    },
  ];
}
