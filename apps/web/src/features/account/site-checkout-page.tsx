import { Button, Link } from "@heroui/react";
import { creditPacks, pricedCreditPack } from "@lycoboai/contracts";
import { useMutation } from "@tanstack/react-query";
import { useRef } from "react";
import { Navigate, useSearchParams } from "react-router";
import { PageLoading } from "../../app/page-loading";
import { useLocale } from "../../i18n/locale-store";
import { useMessages } from "../../i18n/messages";
import { publicSiteUrl } from "../../lib/public-site-url";
import { useEnterpriseSession } from "../auth/auth-client";
import { loginHref } from "../auth/login-navigation";
import { creditsMessages } from "./credits/credits-messages";
import { createCreditCheckout, useCheckoutOptions } from "./wallet-client";

/** 在持有登录 Cookie 的域名续接官网所选档位；确认当前售价后才创建支付订单。 */
export function SiteCheckoutPage() {
  const locale = useLocale();
  const t = useMessages(creditsMessages);
  const [params] = useSearchParams();
  const pack = creditPacks.find(({ id }) => id === params.get("pack"));
  const session = useEnterpriseSession();
  const options = useCheckoutOptions();
  const request = useRef<{ pack: string; key: string } | null>(null);
  const busy = useRef(false);
  const checkout = useMutation({
    mutationFn: (key: string) => {
      if (request.current?.pack !== key) request.current = { pack: key, key: crypto.randomUUID() };
      return createCreditCheckout(key, request.current.key, `/${locale}#pricing`);
    },
    onSuccess: ({ url }) => window.location.assign(url),
    onSettled: () => {
      busy.current = false;
    },
    retry: false,
  });
  if (session.isPending) return <PageLoading />;
  if (pack && !session.isError && !session.data)
    return <Navigate replace to={loginHref(`/${locale}/checkout/buy?pack=${pack.id}`)} />;
  if (session.data && options.isPending) return <PageLoading />;
  const price =
    pack && pricedCreditPack(pack, options.data?.packs.includes(`offer:${pack.id}`) === true);
  const available = price && options.data?.packs.includes(price.key);
  return (
    <main className="route-status">
      <section className="route-status-card">
        <h1>{pack ? t.packNames[pack.id] : t.recharge}</h1>
        {available && (
          <p>
            {t.buyPack(price.credits.toLocaleString(locale))} ·{" "}
            {new Intl.NumberFormat(locale, { style: "currency", currency: "USD" }).format(
              price.amount / 100,
            )}
          </p>
        )}
        {!available && (
          <p role="status">
            {session.isError || options.isError ? t.packsUnavailable : t.packUnavailable}
          </p>
        )}
        {checkout.isError && <p role="alert">{t.checkoutFailed}</p>}
        <div className="route-status-actions">
          {available && (
            <Button
              variant="primary"
              isPending={checkout.isPending}
              onPress={() => {
                if (busy.current) return;
                busy.current = true;
                checkout.mutate(price.key);
              }}
            >
              {checkout.isPending ? t.openingCheckout : t.openCheckout}
            </Button>
          )}
          <Link href={publicSiteUrl(locale, "#pricing")}>{t.checkoutReturn}</Link>
        </div>
      </section>
    </main>
  );
}
