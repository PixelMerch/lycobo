import { creditPacks, imageUnitCredits, pricedCreditPack } from "@lycoboai/contracts";
import {
  legalMessages,
  privacyMessages,
  refundMessages,
  siteFeatureLabels,
  siteFooterMessages,
  siteHeaderMessages,
  siteToolPaths,
  termsMessages,
} from "@lycoboai/site-content";
import { creationGuideMessages } from "./creation-guide-content";
import { homeCopy } from "./home-content";

export const locales = ["en", "zh-CN"] as const;
export type SiteLocale = (typeof locales)[number];

export const features = {
  "product-main-image": {
    tool: siteToolPaths.create,
    image: "/studio/tool-heroes/running-shoe-studio.webp",
    en: [
      siteFeatureLabels.en["product-main-image"],
      "Create white-background, studio, or lifestyle product photos from a reference image.",
    ],
    "zh-CN": [
      siteFeatureLabels["zh-CN"]["product-main-image"],
      "上传商品图，制作白底主图、棚拍图或商品场景图。",
    ],
  },
  "product-image-set": {
    tool: siteToolPaths.variation,
    image: "/studio/tool-heroes/image-set-backpack.webp",
    en: [
      siteFeatureLabels.en["product-image-set"],
      "Plan each shot and generate a coordinated set of main images, lifestyle photos, and close-ups.",
    ],
    "zh-CN": [
      siteFeatureLabels["zh-CN"]["product-image-set"],
      "先规划每张图，再生成风格一致的商品主图、场景图和细节图。",
    ],
  },
  "style-match": {
    tool: siteToolPaths.replica,
    image: "/studio/tool-heroes/style-match-headphones.webp",
    en: [
      siteFeatureLabels.en["style-match"],
      "Use a reference image to guide the framing, lighting, and color of your own product photos.",
    ],
    "zh-CN": [
      siteFeatureLabels["zh-CN"]["style-match"],
      "用参考图的构图、光线和色调重新展示自己的商品。",
    ],
  },
  "textile-variations": {
    tool: siteToolPaths.textile,
    image: "/landing/comforter-studio.webp",
    en: [
      siteFeatureLabels.en["textile-variations"],
      "Create front, overhead, and fabric-detail views for a bedding listing.",
    ],
    "zh-CN": [
      siteFeatureLabels["zh-CN"]["textile-variations"],
      "为床品上架制作正面图、俯拍图和面料细节图。",
    ],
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
export const pageSlugs = [
  ...featureSlugs,
  "pricing",
  "faq",
  "creation-guide",
  ...policySlugs,
] as const;
export type SiteSlug = (typeof pageSlugs)[number];
export type FeatureSlug = (typeof featureSlugs)[number];
export type PolicySlug = (typeof policySlugs)[number];

export const copy = {
  en: {
    home: "AI creative studio",
    tools: siteHeaderMessages.en.tools,
    pricing: siteFooterMessages.en.pricing,
    pricingDescription: `Buy credits in one-time packs for image generation and editing. Each image uses ${imageUnitCredits} credits.`,
    regularPrices: "Standard pack prices",
    checkoutNote: "Current offers, taxes, and the final total appear at checkout.",
    credits: "credits",
    topUp: "Choose a credit pack",
    faq: "Frequently asked questions",
    faqDescription:
      "Learn how to choose reference photos, plan product image sets, and use credits in Lycobo.",
    workspace: siteHeaderMessages.en.workspace,
    start: siteFooterMessages.en.start,
    language: "简体中文",
    navigation: siteHeaderMessages.en.navigation,
    legal: legalMessages.en,
    examples: siteFooterMessages.en.examples,
    questions: [
      [
        "What can I create from one product photo?",
        "Create main images, lifestyle scenes, and close-ups, or match a reference style. Bedding supports front, overhead, and fabric detail views.",
      ],
      [
        "What kind of product photo works best?",
        "Use a sharp, evenly lit photo of the whole product. Add a close-up for materials or patterns.",
      ],
      [
        "Can I review and edit a plan before generating?",
        "The image set planner lists each shot with its prompt and references. Edit them, then select the shots to generate.",
      ],
      [
        "How many credits does a generation cost?",
        `Each image costs ${imageUnitCredits} credits, including in batches. Prompt optimization shows its own cost. Check the total before submitting and the charge in Credit history.`,
      ],
      [
        "Where can I see the credit packs?",
        "Choose a pack in the pricing section and sign in to continue to checkout.",
        "/en#pricing",
        "View credit pack prices",
      ],
      [
        "Do I get my credits back if generation fails?",
        "Credits for confirmed failed images return to the account that was charged. See Credit history for the refund.",
        "/en/refund-policy",
        "Read the Refund Policy",
      ],
      [
        "Who can see the images I upload?",
        "Images are stored privately and restricted by workspace permissions. When you generate, the model provider processes the relevant prompts and reference images.",
        "/en/privacy",
        "Read the Privacy Policy",
      ],
    ],
  },
  "zh-CN": {
    home: "AI 素材创作平台",
    tools: siteHeaderMessages["zh-CN"].tools,
    pricing: siteFooterMessages["zh-CN"].pricing,
    pricingDescription: `一次性购买积分，用于图片生成和编辑。每张图消耗 ${imageUnitCredits} 积分。`,
    regularPrices: "积分包常规价格",
    checkoutNote: "实际优惠、适用税费及付款金额以结账页为准。",
    credits: "积分",
    topUp: "选择积分包",
    faq: "常见问题",
    faqDescription: "了解如何选参考图、规划商品套图，以及 Lycobo 积分如何使用。",
    workspace: siteHeaderMessages["zh-CN"].workspace,
    start: siteFooterMessages["zh-CN"].start,
    language: "English",
    navigation: siteHeaderMessages["zh-CN"].navigation,
    legal: legalMessages["zh-CN"],
    examples: siteFooterMessages["zh-CN"].examples,
    questions: [
      [
        "一张商品图能做出哪些效果？",
        "可以做主图、场景图和细节图，也能匹配参考图的风格。床品支持正面、俯拍和面料特写。",
      ],
      [
        "上传什么样的商品图效果更好？",
        "选光线均匀、商品完整入镜的清晰照片。需要突出材质或花纹时，再补充特写。",
      ],
      [
        "可以先看方案，再生成吗？",
        "套图计划会先列出每张图的提示词和参考图。你可以调整，再勾选要生成的图片。",
      ],
      [
        "一次生成要用多少积分？",
        `每张图片消耗 ${imageUnitCredits} 积分，批量按张数计算。提示词优化单独显示费用。提交前可查看所需积分，扣费记录见「积分明细」。`,
      ],
      [
        "在哪里查看充值积分包？",
        "在价格区选择积分包，登录后即可前往付款。",
        "/zh-CN#pricing",
        "查看积分包价格",
      ],
      [
        "生成失败后，积分会退回吗？",
        "确认失败的图片会退回对应积分至原扣款账户。退款记录见「积分明细」。",
        "/zh-CN/refund-policy",
        "查看退款政策",
      ],
      [
        "上传的图片谁能看到？",
        "图片私密存储，按工作区权限访问。提交生成时，模型服务方会处理相关提示词和参考图。",
        "/zh-CN/privacy",
        "查看隐私政策",
      ],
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
  if (slug === "creation-guide")
    return [siteHeaderMessages[locale].guide, creationGuideMessages[locale].intro] as const;
  if (slug === "pricing") return [t.pricing, t.pricingDescription] as const;
  if (slug === "faq") return [t.faq, t.faqDescription] as const;
  return [t.home, homeCopy[locale].seoDescription] as const;
}
