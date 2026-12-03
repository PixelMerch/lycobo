import {
  accountLocales,
  checkoutPackSchema,
  creditCheckoutSchema,
  type EnterpriseIdentity,
} from "@lycoboai/contracts";
import type { Context, Hono } from "hono";
import { z } from "zod";
import { enterprisePrincipal, trustedAuthRequest } from "../auth/principal";
import type { CheckoutService } from "../billing/service";
import { checkImageRequestLimit } from "../images/rate-limit";
import { type Env, fail, type ImageApiDependencies } from "../images/route-context";

export const siteCheckoutStartPath = "/wallet/checkout/start";

const checkoutForm = z.strictObject({
  locale: z.enum(accountLocales),
  pack: checkoutPackSchema,
  key: z.union([z.uuid(), z.literal("")]),
});

function handoffPath({ locale, pack, key }: z.infer<typeof checkoutForm>, failed = false) {
  const [price, id] = pack.split(":");
  const query = new URLSearchParams({ pack: id ?? "", price: price ?? "" });
  if (key) query.set("intent", key);
  if (failed) query.set("failed", "1");
  return `/${locale}/checkout/buy?${query}`;
}

async function redirectToCreem(
  c: Context<Env>,
  checkout: CheckoutService,
  user: EnterpriseIdentity,
  form: z.infer<typeof checkoutForm>,
) {
  const { key, pack, locale } = form;
  try {
    const result = await checkout.checkout(
      user,
      key,
      pack,
      `/${locale}#pricing`,
      c.req.header("Origin"),
    );
    return c.redirect(creditCheckoutSchema.parse(result).url, 303);
  } catch {
    // 保留原请求编号供主动重试。回执未知时不得自动提交第二个订单。
    return c.redirect(handoffPath(form, true), 303);
  }
}

/** 接收首页在新标签提交的表单，复用工作台会话与 Creem 订单校验。 */
export function registerSiteCheckoutRedirect(
  app: Hono<Env>,
  deps: Pick<ImageApiDependencies, "auth" | "checkout" | "rateLimits">,
) {
  app.post(siteCheckoutStartPath, async (c) => {
    c.header("Referrer-Policy", "no-referrer");
    const { auth, checkout, rateLimits } = deps;
    if (!auth || !trustedAuthRequest(c, auth) || c.req.header("Authorization") !== undefined)
      return fail(c, "UNAUTHORIZED", "请从官网打开购买入口", 403);
    if (!c.req.header("Content-Type")?.startsWith("application/x-www-form-urlencoded"))
      return fail(c, "VALIDATION_ERROR", "请选择有效的积分包", 400);
    const form = checkoutForm.safeParse(
      Object.fromEntries(new URLSearchParams(await c.req.text())),
    );
    if (!form.success) return fail(c, "VALIDATION_ERROR", "请选择有效的积分包", 400);

    const identity = await enterprisePrincipal(c, auth);
    if (!identity) {
      // 登录续接页只登记官网来源；保留来源域名，避免把页面路径带到回跳。
      c.header("Referrer-Policy", "origin");
      const query = new URLSearchParams({ returnTo: handoffPath(form.data) });
      return c.redirect(`/${form.data.locale}/login?${query}`, 303);
    }
    if (!form.data.key) return c.redirect(handoffPath(form.data), 303);
    const { user } = identity;
    const limited = rateLimits && (await checkImageRequestLimit(c, rateLimits, user.userId));
    if (!checkout || limited) return c.redirect(handoffPath(form.data, true), 303);
    return redirectToCreem(c, checkout, user, form.data);
  });
}
