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

function loginCheckoutIntent(returnTo: string) {
  const target = new URL(returnTo, "https://lycobo.invalid");
  const [, locale] = /^\/(en|zh-CN)\/checkout\/buy$/.exec(target.pathname) ?? [];
  if (target.origin !== "https://lycobo.invalid" || !locale) return;
  const { searchParams } = target;
  if (searchParams.get("failed") === "1") return;
  const key = searchParams.get("intent") ?? "";
  const pack = `${searchParams.get("price")}:${searchParams.get("pack")}`;
  return { locale, key, pack };
}

/** 表单访客直达登录页时，把官网发起的购买意图保存在同一标签页。 */
export function rememberCheckoutLoginIntent(returnTo: string, referrer: string) {
  const intent = loginCheckoutIntent(returnTo);
  if (intent) rememberSiteCheckoutIntent(intent.key, intent.pack, referrer);
}

/** 登录成功后在当前标签页提交原购买表单，由服务端校验最新报价并跳转。 */
export function resumeCheckoutLogin(returnTo: string) {
  const intent = loginCheckoutIntent(returnTo);
  if (!intent || !claimSiteCheckoutIntent(intent.key, intent.pack, intent.pack)) return false;
  const form = document.createElement("form");
  form.method = "post";
  form.action = "/api/v1/wallet/checkout/start";
  form.hidden = true;
  for (const [name, value] of Object.entries(intent)) {
    const field = document.createElement("input");
    field.type = "hidden";
    field.name = name;
    field.value = value;
    form.append(field);
  }
  document.body.append(form);
  form.submit();
  return true;
}

/** 只为相同报价重用失败表单的幂等键。确认新报价时生成新的订单请求编号。 */
export function checkoutRetryKey(params: URLSearchParams, quote: string, current: string) {
  if (params.get("failed") !== "1" || quote !== current) return;
  return checkoutReturnSchema.shape.flow.safeParse(params.get("intent")).data;
}
