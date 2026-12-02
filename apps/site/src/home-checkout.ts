import { checkoutOptionsSchema, creditCheckoutSchema, unwrapApiData } from "@lycoboai/contracts";

function clickedPack(event: MouseEvent) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return null;
  return event.target instanceof Element
    ? event.target.closest<HTMLAnchorElement>("a[data-buy-pack]")
    : null;
}

/** 首页已登录买家直接打开所选价格的收银台；跨域会话或价格变化时到同一档位确认。 */
export function bindHomeCheckout() {
  const section = document.querySelector<HTMLElement>(".home-pricing");
  const error = section?.querySelector<HTMLElement>("[data-checkout-error]");
  if (!section || !error) return;
  let submitting = false;
  const keys = new Map<string, string>();
  section.addEventListener("click", async (event) => {
    const link = clickedPack(event);
    if (!link) return;
    event.preventDefault();
    if (submitting) return;
    submitting = true;
    link.setAttribute("aria-busy", "true");
    error.hidden = true;
    const pack = `${section.hasAttribute("data-offer-active") ? "offer" : "regular"}:${link.dataset.buyPack}`;
    try {
      const url = await selectedCheckoutUrl(pack, document.documentElement.lang, keys);
      window.location.assign(url ?? link.href);
    } catch (cause) {
      error.textContent = error.getAttribute(
        cause instanceof PackUnavailable ? "data-unavailable" : "data-failed",
      );
      link.after(error);
      error.hidden = false;
    } finally {
      submitting = false;
      link.removeAttribute("aria-busy");
    }
  });
}

class PackUnavailable extends Error {}

/** 仅当可售档位和页面报价一致时创建订单；未登录或报价变化交回账号域确认。 */
export async function selectedCheckoutUrl(pack: string, locale: string, keys: Map<string, string>) {
  const endpoint = "/api/v1/wallet/checkout";
  const options = await fetch(endpoint, { cache: "no-store", signal: AbortSignal.timeout(10000) });
  if (options.status === 401) return;
  if (!options.ok) throw new Error();
  const available = checkoutOptionsSchema.parse(unwrapApiData(await options.json())).packs;
  if (!available.includes(pack)) {
    const id = pack.split(":")[1];
    if (available.some((option) => option.split(":")[1] === id)) return;
    throw new PackUnavailable();
  }
  // 网络中断时下次点击沿用原请求编号，避免因响应丢失创建两张订单。
  const key = keys.get(pack) ?? crypto.randomUUID();
  keys.set(pack, key);
  const result = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pack, key, returnTo: `/${locale}#pricing` }),
    signal: AbortSignal.timeout(30000),
  });
  if (result.status === 401) return;
  if (!result.ok) throw new Error();
  const { url } = creditCheckoutSchema.parse(unwrapApiData(await result.json()));
  keys.delete(pack);
  return url;
}
