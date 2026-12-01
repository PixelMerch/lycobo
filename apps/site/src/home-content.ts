import type { creditPacks } from "@lycoboai/contracts";

const bagGallery = "/home/bag-gallery.webp";
const bagMacro = "/home/bag-macro.webp";
const bagRaw = "/home/bag-raw.webp";
const beddingDetail = "/home/bedding-detail.webp";
const beddingScene = "/home/bedding-scene.webp";
const espressoRaw = "/home/espresso-raw.webp";
const espressoWhite = "/home/espresso-white.webp";
const fashion = "/home/hero-fashion-scene.webp";
const serumEditorial = "/home/hero-serum-editorial.webp";
const serum = "/home/serum-studio.webp";
const skincare = "/home/skincare-hands.webp";
const sneaker = "/home/sneaker-campaign.webp";
const anorak = "/home/01-stone-anorak-flat.webp";
const anorakModel = "/home/01-stone-anorak-model.webp";
const parka = "/home/02-navy-parka-model.webp";
const overshirt = "/home/04-sage-overshirt-model.webp";

export const homeImages = {
  anorak,
  anorakModel,
  bagGallery,
  bagMacro,
  bagRaw,
  beddingDetail,
  beddingScene,
  espressoRaw,
  espressoWhite,
  fashion,
  serumEditorial,
  serum,
  skincare,
  sneaker,
  parka,
  overshirt,
};

export const heroSlides = [
  {
    key: "commerce",
    images: [
      { src: anorakModel, width: 1024, height: 1280 },
      { src: anorak, width: 800, height: 800 },
      { src: fashion, width: 896, height: 1200 },
      { src: bagMacro, width: 960, height: 960 },
    ],
  },
  {
    key: "video",
    images: [
      { src: "/home/video-ad-concept.webp", width: 640, height: 1067 },
      { src: sneaker, width: 1280, height: 960 },
      { src: serumEditorial, width: 960, height: 1200 },
      { src: skincare, width: 1280, height: 896 },
    ],
  },
] as const;

export const homeExamples = [
  serumEditorial,
  sneaker,
  overshirt,
  skincare,
  parka,
  serum,
  fashion,
  bagGallery,
  beddingScene,
  espressoWhite,
];

export const homeCopy = {
  en: {
    platforms: "E-commerce platforms",
    platformsTitle: "Made for sellers on the marketplaces they already use",
    header: {
      textile: "Textile Variations",
      textileSet: "Home Textile Image Set",
      styleMatch: "Style Match",
      inspiration: "Inspiration",
      guide: "Creation guide",
      language: "Language",
      shortLocale: "EN",
      start: "Start Creating",
    },
    seoDescription:
      "Create studio shots, lifestyle photos, and image sets for your online store. Video ads are coming to Lycobo.",
    hero: {
      commerce: {
        label: "E-commerce Images",
        headline: "Turn product photos into images that sell",
        intro:
          "One reference photo becomes studio shots, lifestyle scenes, and coordinated image sets for every listing.",
        imageAlts: [
          "Model wearing a sand-colored anorak",
          "Original flat-lay photo of the same anorak",
          "Model with a cream coat and brown handbag",
          "Close-up of the handbag clasp",
        ],
      },
      video: {
        label: "Video Ads",
        headline: "Video ads for social commerce",
        intro: "Show how a product works in a short ad for social media.",
        imageAlts: [
          "Concept artwork for a sneaker video ad",
          "Cream and orange sneaker campaign photo",
          "Serum bottle in a woodland scene",
          "Hands holding a skincare tube",
        ],
      },
    },
    actions: ["Create a main image", "Plan an image set", "Create a bedding set"],
    slideLabels: "Lycobo creative tools",
    comingSoon: "Coming soon",
    photoTitle: "From snapshot to main image",
    photoIntro:
      "Start with one everyday photo. Get a clean main image and the close-ups your listing needs.",
    photoDetail: "Detail shot",
    photoAlts: [
      "Brown handbag photographed on a desk",
      "The same handbag in a sunlit studio",
      "Close-up of the handbag clasp",
    ],
    before: "Reference photo",
    after: "Main image",
    demoAlt: ["Espresso machine in a kitchen", "The same espresso machine on a white background"],
    setTitle: "Plan the whole listing in one place",
    setAlt: [
      "Brown handbag reference photo",
      "The handbag in a sunlit studio",
      "Close-up of the handbag clasp",
    ],
    textileTitle: "Give bedding a full set of photos",
    textileDescription: "Show the room, the full bed, and the fabric up close.",
    textileAlt: ["Sage bedding in a sunlit bedroom", "Close-up of the same sage bedding fabric"],
    commerceTitle: "Product photos ready for your listing",
    commerceIntro:
      "Start with a reference photo. Build a clean main image or a full set of scenes and details.",
    commerceLinks: ["Main image", "Image sets"],
    textileCards: ["Room scene", "Fabric close-up", "Bedding image set"],
    facts: ["product image tools", "maximum resolution", "credits per image"],
    galleryTitle: "Product photography examples",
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
      "Model with a cream coat and brown handbag",
      "Brown handbag in a sunlit studio",
      "Sage bedding in a sunlit bedroom",
      "Espresso machine on a white background",
    ],
    closingTitle: "Start with a photo of your product",
    faqMore: "All questions",
    closingIntro:
      "Upload a reference photo, review the plan, and generate your first listing images.",
    rights: "All rights reserved.",
    menu: "Menu",
    footerTools: "Product tools",
    footerExplore: "Resources",
    skip: "Skip to content",
  },
  "zh-CN": {
    platforms: "电商平台",
    platformsTitle: "为各大电商平台的卖家打造",
    header: {
      textile: "家纺裂变",
      textileSet: "家纺套图",
      styleMatch: "复制爆款",
      inspiration: "灵感库",
      guide: "创作指南",
      language: "语言",
      shortLocale: "中文",
      start: "开始创作",
    },
    seoDescription: "用 Lycobo 制作商品主图、场景图和风格一致的上架套图。带货视频广告即将推出。",
    hero: {
      commerce: {
        label: "电商素材图",
        headline: "把商品图，变成能卖货的上架素材",
        intro: "用自己的商品图制作白底主图、场景图和风格一致的商品套图。",
        imageAlts: [
          "模特穿着沙色冲锋衣的成片",
          "同一件冲锋衣的平铺原图",
          "模特穿着奶油色外套并手提棕色包",
          "手提包金属搭扣特写",
        ],
      },
      video: {
        label: "视频广告",
        headline: "把商品拍成带货短视频",
        intro: "用短视频展示商品用法和卖点。",
        imageAlts: [
          "运动鞋视频广告概念图",
          "米白和橙色运动鞋成片",
          "林地中的精华液瓶",
          "手持护肤软管的特写",
        ],
      },
    },
    actions: ["制作商品主图", "规划商品套图", "制作家纺套图"],
    slideLabels: "Lycobo 创作工具",
    comingSoon: "即将推出",
    photoTitle: "从原图到商品主图",
    photoIntro: "一张随手拍的商品图，做出干净的主图和上架需要的细节图。",
    photoDetail: "细节图",
    photoAlts: ["桌面上随手拍的棕色皮包", "同款皮包的自然光棚拍主图", "棕色皮包的锁扣特写"],
    before: "参考原图",
    after: "商品主图",
    demoAlt: ["放在厨房台面上的咖啡机", "同一台咖啡机的白底主图"],
    setTitle: "一次规划整套上架图",
    setAlt: ["棕色皮包的参考原图", "棕色皮包的自然光棚拍图", "棕色皮包的锁扣特写"],
    textileTitle: "一套床品，拍全每个角度",
    textileDescription: "从整床铺拍到面料特写，为同款床品准备一整组图片。",
    textileAlt: ["阳光下的鼠尾草绿床品场景图", "同款鼠尾草绿床品的面料特写"],
    commerceTitle: "为商品上架制作整套图片",
    commerceIntro: "上传一张参考图，制作白底主图，也可以一次规划整套场景图和细节图。",
    commerceLinks: ["商品主图", "商品套图"],
    textileCards: ["铺床场景", "面料特写", "床品套图"],
    facts: ["种商品图片工具", "最高输出分辨率", "积分／张"],
    galleryTitle: "商品图片示例",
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
    closingTitle: "从你手上的商品图开始",
    faqMore: "全部问题",
    closingIntro: "上传一张参考图，确认拍摄方案，生成第一批上架图片。",
    rights: "保留所有权利。",
    menu: "菜单",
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
  trialLead: string;
  estimate: (credits: number) => string;
}

/** 首页价格区文案；积分、价格和单张成本都由契约里的积分包实时计算。 */
export const pricingCopy: Record<"en" | "zh-CN", PricingCopy> = {
  en: {
    title: "Credits that grow with your catalog",
    intro:
      "Buy a one-time credit pack and use it across every tool. You see the total cost before each generation.",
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
      starter: "Create main images and lifestyle scenes for a small product launch.",
      catalog: "Build complete image sets for multiple product listings.",
      production: "Refresh a seasonal catalog and prepare several sets of campaign visuals.",
      bulk: "Create and revise images for frequent, large product launches.",
    },
    recommended: "Recommended",
    highVolume: "High-volume",
    credits: "credits",
    images: (count) => `About ${count} images`,
    perImage: (price) => `${price} / image`,
    save: (rate) => `${rate}% less per image`,
    buy: "Buy credits",
    trialLead: "New to Lycobo? Start small.",
    estimate: (credits) =>
      `Standard prices. Image counts assume ${credits} credits per image. Offers, taxes, and the final total appear at checkout.`,
  },
  "zh-CN": {
    title: "积分随用随买，跟上你的上新节奏",
    intro: "一次购买积分包，所有工具通用。每次生成前都能看到总消耗。",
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
      starter: "为小批新品制作主图和场景图，准备上架素材。",
      catalog: "为多款商品制作成套图片，覆盖主图与详情页。",
      production: "集中更新一季商品图，为推广准备多套素材。",
      bulk: "适合高频出图，覆盖大批量上新和持续迭代。",
    },
    recommended: "推荐充值",
    highVolume: "高频出图",
    credits: "积分",
    images: (count) => `约 ${count} 张图片`,
    perImage: (price) => `${price} / 张`,
    save: (rate) => `单张便宜 ${rate}%`,
    buy: "购买积分",
    trialLead: "第一次用 Lycobo？先小额试试。",
    estimate: (credits) =>
      `以上为常规价，按每张 ${credits} 积分估算出图张数。实际优惠、适用税费及付款金额以结账页为准。`,
  },
};
