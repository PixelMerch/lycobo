import type { creditPacks } from "@lycoboai/contracts";
import { sitePhotoExamples, sitePhotoUrl } from "@lycoboai/site-content";

export const homeImages = {
  bagRaw: sitePhotoUrl("/home/bag-raw.webp"),
  espressoRaw: sitePhotoUrl("/home/espresso-raw.webp"),
};

/** 商品展板对齐同款鞋的前后视角，家纺展板展示同一套床品的三种构图。 */
export const workflowImages = {
  shoe: {
    reference: sitePhotoUrl("/home/workflow-shoe-reference.webp"),
    main: sitePhotoUrl("/home/workflow-shoe-main.webp"),
    campaign: sitePhotoUrl("/home/workflow-shoe-campaign.webp"),
    detail: sitePhotoUrl("/home/workflow-shoe-detail.webp"),
  },
  bedding: [
    sitePhotoUrl("/home/workflow-linen-room.webp"),
    sitePhotoUrl("/home/workflow-linen-weave.webp"),
    sitePhotoUrl("/home/workflow-linen-folded.webp"),
  ],
} as const;

/** 同款手袋由透明底的正侧面过渡到手提场景及五金、包身特写。 */
export const heroImages = {
  campaign: { src: sitePhotoUrl("/home/hero-citron-bag-campaign.webp"), width: 2048, height: 1152 },
  previews: [
    {
      shot: "main",
      src: sitePhotoUrl("/home/hero-citron-bag-front.webp"),
      width: 338,
      height: 397,
    },
    {
      shot: "angle",
      src: sitePhotoUrl("/home/hero-citron-bag-angle.webp"),
      width: 500,
      height: 555,
    },
    { shot: "grip", src: sitePhotoUrl("/home/hero-citron-bag-grip.webp"), width: 500, height: 400 },
    {
      shot: "detail",
      src: sitePhotoUrl("/home/hero-citron-bag-detail.webp"),
      width: 512,
      height: 512,
    },
    {
      shot: "handle",
      src: sitePhotoUrl("/home/hero-citron-bag-handle.webp"),
      width: 416,
      height: 416,
    },
    {
      shot: "gusset",
      src: sitePhotoUrl("/home/hero-citron-bag-gusset.webp"),
      width: 512,
      height: 512,
    },
  ],
} as const;

export const homeExamples = sitePhotoExamples.map(({ image }) => image);

export const homeCopy = {
  en: {
    platforms: "E-commerce platforms",
    platformsTitle: "For online sellers",
    header: {
      textile: "Textile Variations",
      textileSet: "Home Textile Image Set",
      styleMatch: "Style Match",
      inspiration: "Inspiration",
      guide: "Creation guide",
      language: "Language",
      shortLocale: "EN",
    },
    seoDescription:
      "Create studio shots, lifestyle photos, and image sets for your online store with Lycobo.",
    hero: {
      headline: "Product photos",
      headlineAccent: "that stand out.",
      intro:
        "Create product hero shots and multi-angle image sets, or match the style of a reference photo.",
      imageAlts: {
        main: "Front view of the citron handbag",
        angle: "Three-quarter view showing the shape and depth of the citron handbag",
        grip: "A hand holding the curved leather handle",
        campaign: "A hand lifting the citron handbag against a deep teal backdrop",
        detail: "Close-up of the citron leather and gold-tone clasp",
        handle: "A stitched leather handle loops through a gold-tone ring",
        gusset: "The folded side panel and stitching at the base of the bag",
      },
    },
    actions: ["Create a main image", "Plan an image set", "Create a bedding set"],
    photoTitle: "From snapshot to main image",
    photoVideoLabel: "From a flat-lay anorak to an on-model product photo",
    before: "Reference photo",
    after: "Main image",
    shoeAlt: {
      reference: "Cream mesh sneaker with an orange suede heel on a plain grey surface",
      main: "Side view of the same sneaker in directional light on a pistachio backdrop",
      campaign: "Cream and orange sneaker worn with cotton trousers on a pale green step",
      detail: "Stitching where the orange suede heel meets the cream knit upper",
    },
    mainImageNote: "Choose a white background or a studio setting.",
    setTitle: "On-foot, side and detail shots of the same shoe.",
    textileTitle: "One bedding set, three views",
    textileAlt: [
      "Sage linen bedding with ivory trim in a softly lit room",
      "Ivory binding and stitching along the edge of the sage linen",
      "Matching pillowcases stacked on the folded sage bedding",
    ],
    commerceTitle: "Photos for your product listing",
    commerceIntro: "Use one product photo to create a main image or plan a set.",
    commerceLinks: ["Main image", "Image sets"],
    textileCards: ["Room scene", "Fabric close-up", "Folded set"],
    facts: ["product image tools", "maximum resolution", "credits per image"],
    galleryTitle: "Product photo examples",
    galleryOriginal: "Hover for original",
    galleryTags: [
      "Beauty",
      "Footwear",
      "Apparel",
      "Beauty",
      "Apparel",
      "Beauty",
      "Apparel",
      "Bags",
      "Home textiles",
      "Appliances",
    ],
    galleryAlts: [
      "Serum bottle in a woodland scene",
      "Cream and orange sneaker campaign photo",
      "Model in a sage overshirt",
      "Hands holding a skincare tube",
      "Model in a navy parka",
      "Serum bottle on a limestone surface",
      "Model in a beige coat carrying a brown handbag",
      "Brown handbag in a sunlit studio",
      "Sage bedding in a sunlit bedroom",
      "Espresso machine on a white background",
    ],
    closingTitle: "Start with one product photo",
    closingIntro: "Choose a shooting style and generate your first image.",
    rights: "All rights reserved.",
    menu: "Menu",
    footerDescription: "Studio shots, lifestyle photos, and close-ups with a consistent look.",
    footerTools: "Product tools",
    footerExplore: "Resources",
    skip: "Skip to content",
  },
  "zh-CN": {
    platforms: "电商平台",
    platformsTitle: "为电商卖家制作商品图",
    header: {
      textile: "家纺裂变",
      textileSet: "家纺套图",
      styleMatch: "复制爆款",
      inspiration: "灵感库",
      guide: "创作指南",
      language: "语言",
      shortLocale: "中文",
    },
    seoDescription: "用 Lycobo 制作商品主图、场景图和风格一致的上架套图。",
    hero: {
      headline: "让商品图",
      headlineAccent: "脱颖而出",
      intro: "制作商品主图和多角度套图，也能匹配参考图的拍摄风格。",
      imageAlts: {
        main: "香柠黄手袋正面",
        angle: "香柠黄手袋的斜侧面，展示包身的轮廓和厚度",
        grip: "手握弧形皮革提手的局部特写",
        campaign: "深孔雀绿布景前，一只手提起香柠黄手袋",
        detail: "香柠黄包身的皮纹与金色搭扣特写",
        handle: "皮质提手与金色连接环的缝合细节",
        gusset: "手袋侧面折边与底角走线特写",
      },
    },
    actions: ["制作商品主图", "规划商品套图", "制作家纺套图"],
    photoTitle: "从原图到商品主图",
    photoVideoLabel: "从冲锋衣平铺原图到模特上身主图的演示视频",
    before: "参考原图",
    after: "商品主图",
    shoeAlt: {
      reference: "灰色台面上的奶油白网面运动鞋，后跟拼接橙色麂皮",
      main: "同款运动鞋的侧面主图，浅开心果绿布景上落着一道侧光",
      campaign: "模特穿着奶油白与橙色运动鞋，脚尖点在浅绿色台阶上",
      detail: "橙色麂皮后跟与奶油白网面接合处的双线缝合细节",
    },
    mainImageNote: "可选白底或棚拍背景。",
    setTitle: "同款鞋的上脚照、侧面照和鞋跟特写。",
    textileTitle: "一套床品，三种视角",
    textileAlt: [
      "柔和窗光下铺着鼠尾草绿亚麻床品的卧室",
      "鼠尾草绿亚麻面料的象牙白包边和细密走线",
      "配套枕套叠放在折好的鼠尾草绿床品上",
    ],
    commerceTitle: "商品主图与套图",
    commerceIntro: "用一张原图生成主图，也可以规划整套场景图和细节图。",
    commerceLinks: ["商品主图", "商品套图"],
    textileCards: ["铺床场景", "面料特写", "套件叠放"],
    facts: ["种商品图片工具", "最高输出分辨率", "积分／张"],
    galleryTitle: "商品图示例",
    galleryOriginal: "悬停看原图",
    galleryTags: ["美妆", "鞋履", "服装", "美妆", "服装", "美妆", "服装", "箱包", "家纺", "家电"],
    galleryAlts: [
      "林间的精华瓶广告图",
      "米橙色运动鞋广告图",
      "穿鼠尾草绿衬衫的模特",
      "手持护肤软管的场景图",
      "穿藏蓝外套的模特",
      "石台上的精华瓶棚拍",
      "穿米色风衣搭配棕色皮包的模特",
      "棕色皮包的自然光棚拍图",
      "阳光下的鼠尾草绿床品场景图",
      "白底咖啡机主图",
    ],
    closingTitle: "从一张商品原图开始",
    closingIntro: "选好拍摄风格，生成第一张商品图。",
    rights: "保留所有权利。",
    menu: "菜单",
    footerDescription: "白底主图、场景图、细节特写，整套风格一致。",
    footerTools: "图片工具",
    footerExplore: "资源",
    skip: "跳到正文",
  },
} as const;

type PackId = (typeof creditPacks)[number]["id"];

interface PricingCopy {
  title: string;
  intro: string;
  packs: string;
  names: Record<PackId, string>;
  descriptions: Record<PackId, string>;
  recommended: string;
  highVolume: string;
  credits: string;
  images: (count: string) => string;
  perImage: (price: string) => string;
  save: (rate: number) => string;
  buy: string;
  unavailable: string;
  checkoutError: string;
  baseline: string;
  bonus: (credits: string, rate: string) => string;
  estimate: (credits: number) => string;
}

/** 首页价格区文案；积分、价格和单张成本都由契约里的积分包实时计算。 */
export const pricingCopy: Record<"en" | "zh-CN", PricingCopy> = {
  en: {
    title: "Image credit packs",
    intro: "One-time packs work across all tools. See the credit cost before you generate.",
    packs: "Credit packs",
    names: {
      trial: "Trial",
      starter: "Starter",
      catalog: "Catalog",
      production: "Production",
      bulk: "Bulk",
    },
    descriptions: {
      trial: "Try different lighting and compositions for one product.",
      starter: "Main images and lifestyle shots for a small launch.",
      catalog: "Photo sets for several product listings.",
      production: "Seasonal catalog updates and campaign shots.",
      bulk: "Frequent launches and large batches of images.",
    },
    recommended: "Recommended",
    highVolume: "High-volume",
    credits: "credits",
    images: (count) => `About ${count} images`,
    perImage: (price) => `${price} / image`,
    save: (rate) => `${rate}% less per image`,
    buy: "Buy credits",
    unavailable: "This pack is currently unavailable for this account.",
    checkoutError: "Couldn’t open checkout. Please try again.",
    baseline: "Baseline cost per image",
    bonus: (credits, rate) => `${credits} bonus credits · +${rate}`,
    estimate: (credits) =>
      `Image counts assume ${credits} credits per image and include any bonus credits. Taxes and the final total appear at checkout.`,
  },
  "zh-CN": {
    title: "生图积分包",
    intro: "积分按包购买，各工具通用。生成前可查看所需积分。",
    packs: "积分包",
    names: {
      trial: "体验包",
      starter: "入门包",
      catalog: "多款包",
      production: "量产包",
      bulk: "批量包",
    },
    descriptions: {
      trial: "为单个商品试做主图，比较不同构图和光线。",
      starter: "为小批新品制作主图和场景图。",
      catalog: "为多款商品制作上架套图。",
      production: "更新整季商品图和推广素材。",
      bulk: "适合频繁上新和大批量出图。",
    },
    recommended: "推荐充值",
    highVolume: "高频出图",
    credits: "积分",
    images: (count) => `约 ${count} 张图片`,
    perImage: (price) => `${price} / 张`,
    save: (rate) => `单张便宜 ${rate}%`,
    buy: "购买积分",
    unavailable: "此账号暂时无法购买该积分包。",
    checkoutError: "暂时无法打开收银台，请重试。",
    baseline: "单张成本比较基准",
    bonus: (credits, rate) => `赠 ${credits} 积分 · +${rate}`,
    estimate: (credits) =>
      `按每张 ${credits} 积分估算，活动期间包含赠送积分。税费及最终金额以结账页为准。`,
  },
};
