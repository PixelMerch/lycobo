import { creditPacks, imageUnitCredits, pricedCreditPack } from "@lycoboai/contracts";
import {
  legalMessages,
  privacyMessages,
  refundMessages,
  termsMessages,
} from "@lycoboai/site-content";
import { homeCopy } from "./home-content";

export const locales = ["en", "zh-CN"] as const;
export type SiteLocale = (typeof locales)[number];

export const features = {
  "product-main-image": {
    tool: "/dashboard/commerce/create",
    image: "/studio/tool-heroes/running-shoe-studio.webp",
    en: [
      "Product Main Image",
      "Create white-background, studio, or lifestyle product photos from a reference image.",
    ],
    "zh-CN": ["商品主图", "上传商品图，制作白底主图、棚拍图或商品场景图。"],
  },
  "product-image-set": {
    tool: "/dashboard/commerce/smart-variation",
    image: "/studio/tool-heroes/image-set-backpack.webp",
    en: [
      "Product Image Set",
      "Plan each shot and generate a coordinated set of main images, lifestyle photos, and close-ups.",
    ],
    "zh-CN": ["商品套图", "先规划每张图，再生成风格一致的商品主图、场景图和细节图。"],
  },
  "style-match": {
    tool: "/dashboard/commerce/replica",
    image: "/studio/tool-heroes/style-match-headphones.webp",
    en: [
      "Style Match",
      "Use a reference image to guide the framing, lighting, and color of your own product photos.",
    ],
    "zh-CN": ["参考图风格匹配", "用参考图的构图、光线和色调重新展示自己的商品。"],
  },
  "textile-variations": {
    tool: "/dashboard/commerce/textile-set",
    image: "/landing/comforter-studio.webp",
    en: [
      "Textile Variations",
      "Create front, overhead, and fabric-detail views for a bedding listing.",
    ],
    "zh-CN": ["家纺套图", "为床品上架制作正面图、俯拍图和面料细节图。"],
  },
} as const;

export const policies = {
  privacy: privacyMessages,
  terms: termsMessages,
  "refund-policy": refundMessages,
};

export const featureSlugs = [
  "product-main-image",
  "product-image-set",
  "style-match",
  "textile-variations",
] as const;
export const policySlugs = ["privacy", "terms", "refund-policy"] as const;
export const pageSlugs = [...featureSlugs, "pricing", "faq", ...policySlugs] as const;
export type SiteSlug = (typeof pageSlugs)[number];
export type FeatureSlug = (typeof featureSlugs)[number];
export type PolicySlug = (typeof policySlugs)[number];

export const copy = {
  en: {
    home: "AI creative studio",
    tools: "Product Images",
    pricing: "Pricing",
    pricingDescription: `Buy credits in one-time packs for image generation and editing. Each image uses ${imageUnitCredits} credits.`,
    regularPrices: "Standard pack prices",
    checkoutNote: "Current offers, taxes, and the final total appear at checkout.",
    credits: "credits",
    topUp: "Open workspace to top up",
    faq: "Frequently asked questions",
    faqDescription:
      "Learn how to choose reference photos, plan product image sets, and use credits in Lycobo.",
    signIn: "Sign in",
    start: "Start creating",
    language: "简体中文",
    navigation: "Main navigation",
    legal: legalMessages.en,
    examples: "Example product images",
    questions: [
      [
        "What can I create from one product photo?",
        "Create a main image, a lifestyle scene, or a close-up. For bedding, you can also create front, overhead, and fabric-detail views.",
      ],
      [
        "Can I review the plan before generating?",
        "The image set planner shows the prompt and references for each shot. Edit the plan and select the shots you want to generate.",
      ],
      [
        "How many credits does an image cost?",
        `Each generated image uses ${imageUnitCredits} credits. The workspace shows the total before you submit the task.`,
      ],
      [
        "What happens when generation fails?",
        "Credits for confirmed failed images are returned to the account that was charged.",
      ],
    ],
  },
  "zh-CN": {
    home: "AI 素材创作平台",
    tools: "商品图片",
    pricing: "价格",
    pricingDescription: `一次性购买积分，用于图片生成和编辑。每张图消耗 ${imageUnitCredits} 积分。`,
    regularPrices: "积分包常规价格",
    checkoutNote: "实际优惠、适用税费及付款金额以结账页为准。",
    credits: "积分",
    topUp: "前往工作台充值",
    faq: "常见问题",
    faqDescription: "了解如何选参考图、规划商品套图，以及 Lycobo 积分如何使用。",
    signIn: "登录",
    start: "开始创作",
    language: "English",
    navigation: "主导航",
    legal: legalMessages["zh-CN"],
    examples: "商品图片示例",
    questions: [
      [
        "一张商品图能做出哪些效果？",
        "可以做商品主图、场景图和细节图。床品也支持正面图、俯拍图和面料特写。",
      ],
      [
        "可以先看方案，再生成吗？",
        "套图计划会先列出每张图的提示词和参考图。可以修改方案，再勾选要生成的图片。",
      ],
      [
        "生成一张图片需要多少积分？",
        `每张图消耗 ${imageUnitCredits} 积分。工作台会在提交前显示总消耗。`,
      ],
      ["生成失败会退积分吗？", "确认失败的图片会将对应积分退回原扣款账户。"],
    ],
  },
};

export const regularPacks = creditPacks.map((pack) => pricedCreditPack(pack, false));

/** 生成公开官网语言路径，供导航、索引和站点地图共用。 */
export function sitePath(locale: SiteLocale, slug?: SiteSlug) {
  return slug ? `/${locale}/${slug}` : `/${locale}`;
}

/** 公开页面入口先到工作台同域登录，登录后回到原本要访问的工具。 */
export function appLink(locale: SiteLocale, path = "/dashboard") {
  const origin = import.meta.env.DEV ? "http://localhost:5173" : "https://app.lycobo.com";
  return `${origin}/${locale}${path}`;
}

/** 生成当前公开页面的标题和描述。 */
export function pageDetails(locale: SiteLocale, slug?: SiteSlug) {
  const t = copy[locale];
  const feature = featureSlugs.find((name) => name === slug);
  if (feature) return features[feature][locale];
  const policy = policySlugs.find((name) => name === slug);
  if (policy) return [policies[policy][locale].title, policies[policy][locale].intro] as const;
  if (slug === "pricing") return [t.pricing, t.pricingDescription] as const;
  if (slug === "faq") return [t.faq, t.faqDescription] as const;
  return [t.home, homeCopy[locale].seoDescription] as const;
}
