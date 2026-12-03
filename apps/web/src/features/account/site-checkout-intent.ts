import { checkoutPackSchema, checkoutReturnSchema } from "@lycoboai/contracts";
import { publicSiteOrigin } from "../../lib/public-site-url";

/** 仅登记来自官网的新标签点击；第三方直链、收藏与地址栏打开保留手动确认。 */
export function rememberSiteCheckoutIntent(id: string, price: string, referrer: string) {
  if (!checkoutReturnSchema.shape.flow.safeParse(id).success) return;
  if (!checkoutPackSchema.safeParse(price).success) return;
  try {
    if (!referrer || new URL(referrer).origin !== publicSiteOrigin()) return;
    const key = `lycobo.checkout.intent.${id}`;
    if (sessionStorage.getItem(key) === null) sessionStorage.setItem(key, price);
  } catch {
    // 标签页存储不可用时保留手动确认。
  }
}

/** 登录回跳后只领取一次原报价；同一编号同时作为服务端请求的幂等键。 */
export function claimSiteCheckoutIntent(id: string, quote: string, current: string) {
  if (!id) return false;
  try {
    const key = `lycobo.checkout.intent.${id}`;
    if (sessionStorage.getItem(key) !== quote) return false;
    sessionStorage.setItem(key, "used");
    return current === quote;
  } catch {
    return false;
  }
}
