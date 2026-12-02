/** 已逐张校验并登记在 media_site_assets 的公开摄影素材版本。 */
export function sitePhotoUrl(path: string) {
  return `https://static.lycobo.com/site-20261202${path}`;
}

/** 首页示例墙与灵感库共用同一组商品成片及其构图。 */
export const sitePhotoExamples = [
  {
    id: "hero-serum-editorial",
    category: "scene",
    shape: "portrait",
    image: sitePhotoUrl("/home/hero-serum-editorial.webp"),
  },
  {
    id: "sneaker-campaign",
    category: "product",
    shape: "landscape",
    image: sitePhotoUrl("/home/sneaker-campaign.webp"),
  },
  {
    id: "04-sage-overshirt-model",
    category: "scene",
    shape: "portrait",
    image: sitePhotoUrl("/home/04-sage-overshirt-model.webp"),
  },
  {
    id: "skincare-hands",
    category: "scene",
    shape: "landscape",
    image: sitePhotoUrl("/home/skincare-hands.webp"),
  },
  {
    id: "02-navy-parka-model",
    category: "scene",
    shape: "portrait",
    image: sitePhotoUrl("/home/02-navy-parka-model.webp"),
  },
  {
    id: "serum-studio",
    category: "product",
    shape: "landscape",
    image: sitePhotoUrl("/home/serum-studio.webp"),
  },
  {
    id: "hero-fashion-scene",
    category: "scene",
    shape: "portrait",
    image: sitePhotoUrl("/home/hero-fashion-scene.webp"),
  },
  {
    id: "bag-gallery",
    category: "product",
    shape: "landscape",
    image: sitePhotoUrl("/home/bag-gallery.webp"),
  },
  {
    id: "bedding-scene",
    category: "textile",
    shape: "landscape",
    image: sitePhotoUrl("/home/bedding-scene.webp"),
  },
  {
    id: "espresso-white",
    category: "product",
    shape: "landscape",
    image: sitePhotoUrl("/home/espresso-white.webp"),
  },
] as const;
