import { z } from "zod";

/** 前后端共享一次性积分包目录，基础积分对应支付渠道交付，美元金额统一使用美分。 */
export const creditPacks = [
  { id: "trial", credits: 102, offerAmountMinor: 299, bonusCredits: 2 },
  { id: "starter", credits: 700, offerAmountMinor: 1999, bonusCredits: 40 },
  { id: "catalog", credits: 1480, offerAmountMinor: 3999, bonusCredits: 120 },
  { id: "production", credits: 2540, offerAmountMinor: 5999, bonusCredits: 280 },
  { id: "bulk", credits: 4800, offerAmountMinor: 9999, bonusCredits: 680 },
] as const;

export const defaultCreditOfferEnd = "2027-01-16T16:00:00Z";
export const checkoutPackSchema = z
  .string()
  .regex(/^(offer|regular):(trial|starter|catalog|production|bulk)$/);
export const checkoutOptionsSchema = z.object({
  packs: z.array(checkoutPackSchema),
  offerEnd: z.iso.datetime(),
});
export const creditCheckoutSchema = z.object({ url: z.url({ protocol: /^https$/ }) });

/** 支付回跳只允许公开页面和工作台，浏览器查询参数不进入支付渠道。 */
export const checkoutReturnPathSchema = z
  .string()
  .max(160)
  .regex(
    /^\/(?:en|zh-CN)(?:\/?(?:#pricing)?|\/(?:dashboard(?:\/(?:commerce\/(?:create|replica|textile-set|smart-variation)|video|free-canvas|assets))?|inspiration|docs|terms|privacy|refund-policy)\/?)$/,
  );

/** 回跳编号只用于找到发起支付的浏览器窗口。 */
export const checkoutReturnSchema = z.object({ flow: z.uuid(), from: checkoutReturnPathSchema });

/** 解析服务端与展示共用的活动截止时间。 */
export function creditOfferEnd(value: unknown) {
  return z.iso.datetime().safeParse(value).data ?? defaultCreditOfferEnd;
}

/** 生成可售价格和到账积分，活动与常规定价用稳定套餐编号区分。 */
export function pricedCreditPack(pack: (typeof creditPacks)[number], includeOffer: boolean) {
  const offerBonus = includeOffer ? pack.bonusCredits : 0;
  // 在原到账总额上多赠 10%，向上取整保证每档至少多赠一成。
  const bonusCredits = offerBonus + Math.ceil((pack.credits + offerBonus) / 10);
  return {
    key: `${includeOffer ? "offer" : "regular"}:${pack.id}`,
    credits: pack.credits + bonusCredits,
    bonusCredits,
    amount: includeOffer ? pack.offerAmountMinor : Math.round((pack.offerAmountMinor * 3) / 2),
  };
}
