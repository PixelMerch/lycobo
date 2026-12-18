import { BillingError, type PaymentProvider } from "@lycoboai/billing";
import {
  checkoutPackSchema,
  checkoutReturnPathSchema,
  creditOfferEnd,
  creditPacks,
  type ImageScope,
  pricedCreditPack,
} from "@lycoboai/contracts";
import type { ImageRuntimeRepository } from "@lycoboai/db";
import { z } from "zod";

type BillingRepository = Pick<
  ImageRuntimeRepository,
  | "billingCustomer"
  | "billingEmail"
  | "saveBillingCustomer"
  | "createBillingOrder"
  | "saveBillingCheckout"
>;

function readProducts(config: string | undefined): Record<string, string | undefined> {
  if (!config) return {};
  return z
    .partialRecord(checkoutPackSchema, z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/))
    .parse(JSON.parse(config));
}

function checkoutReturnUrl(home: string, key: string, returnTo: string | undefined) {
  const route = checkoutReturnPathSchema.safeParse(returnTo);
  if (!route.success) return home;
  // 用服务端配置的站点来源组装回跳 URL，禁止买家选择外部站点。
  const locale = route.data.startsWith("/zh-CN") ? "zh-CN" : "en";
  const url = new URL(`/${locale}/checkout/return`, home);
  url.search = new URLSearchParams({ flow: key, from: route.data }).toString();
  return url.href;
}

/** 按站内买家和服务端目录创建收银台，将支付窗口交回发起页面。 */
export function checkoutService(
  repository: BillingRepository,
  provider: PaymentProvider,
  config: {
    products?: string | undefined;
    offerEnd?: string | undefined;
    successUrl: string;
    trustedOrigins: readonly string[];
  },
) {
  const products = readProducts(config.products);
  const offerEnd = creditOfferEnd(config.offerEnd);
  const available = () => {
    const includeOffer = Date.now() < Date.parse(offerEnd);
    return creditPacks
      .map((pack) => {
        const { key, amount, bonusCredits } = pricedCreditPack(pack, includeOffer);
        // 正式收银台只交付购买积分，站内赠送额度随订单保存。
        return { key, amount, credits: pack.credits, bonusCredits };
      })
      .flatMap((pack) => {
        const productId = products[pack.key];
        return productId ? [{ ...pack, productId }] : [];
      });
  };
  async function resolveCustomer(scope: ImageScope, email: string) {
    const existing = await repository.billingCustomer(scope, provider.id);
    if (existing) return existing;
    const customer = await provider.customer({ userId: scope.userId, email });
    return repository.saveBillingCustomer(scope, provider.id, customer);
  }
  return {
    offerEnd,
    async options(scope: ImageScope) {
      const eligible = await repository.billingEmail(scope);
      return { packs: eligible ? available().map((pack) => pack.key) : [], offerEnd };
    },
    async checkout(
      scope: ImageScope,
      key: string,
      packKey: string,
      returnTo?: string,
      requestOrigin?: string,
    ) {
      const pack = available().find(({ key }) => key === packKey);
      if (!pack) throw new BillingError("BILLING_UNAVAILABLE");
      // 已有渠道客户记录也要重新校验当前工作区的充值资格。
      const email = await repository.billingEmail(scope);
      if (!email) throw new BillingError("BILLING_UNAVAILABLE");
      const customer = await resolveCustomer(scope, email);
      const order = await repository.createBillingOrder(scope, key, {
        ...pack,
        provider: provider.id,
        customerId: customer.customerId,
      });
      if (order.url) return { url: order.url };
      // Creem 的 request_id 用于关联订单。回执丢失时保留原订单，避免以同一单号新建收银台。
      if (!order.fresh) throw new BillingError("BILLING_UNAVAILABLE");
      // 工作区弹窗需要同源通信，官网回跳也保留发起域名。只使用服务端信任的来源。
      const returnOrigin = config.trustedOrigins.find((origin) => origin === requestOrigin);
      const checkout = await provider.checkout({
        ...pack,
        orderId: order.id,
        customerId: customer.customerId,
        successUrl: checkoutReturnUrl(returnOrigin ?? config.successUrl, key, returnTo),
      });
      await repository.saveBillingCheckout(scope, order.id, checkout);
      return { url: checkout.url };
    },
  };
}
export type CheckoutService = ReturnType<typeof checkoutService>;
