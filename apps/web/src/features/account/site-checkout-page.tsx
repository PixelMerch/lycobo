import { Button, Link } from "@heroui/react";
import { checkoutPackSchema, creditPacks, pricedCreditPack } from "@lycoboai/contracts";
import { useMutation } from "@tanstack/react-query";
import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { PageLoading } from "../../app/page-loading";
import { useLocale } from "../../i18n/locale-store";
import { useMessages } from "../../i18n/messages";
import { publicSiteUrl } from "../../lib/public-site-url";
import { useEnterpriseSession } from "../auth/auth-client";
import { loginHref } from "../auth/login-navigation";
import { creditsMessages } from "./credits/credits-messages";
import {
  checkoutRetryKey,
  claimSiteCheckoutIntent,
  rememberSiteCheckoutIntent,
} from "./site-checkout-intent";
import { createCreditCheckout, useCheckoutOptions } from "./wallet-client";

/** 在持有登录 Cookie 的域名续接官网所选档位；报价一致时自动打开收银台，需要用户决定时显示当前档位。 */
export function SiteCheckoutPage() {
  const locale = useLocale();
  const t = useMessages(creditsMessages);
  const [params] = useSearchParams();
  const pack = creditPacks.find(({ id }) => id === params.get("pack"));
  const session = useEnterpriseSession();
  const options = useCheckoutOptions();
  const { startCheckout, isError, isOpening } = useSiteCheckout(`/${locale}#pricing`);
  const intentId = params.get("intent") ?? "";
  const quote = `${params.get("price")}:${pack?.id}`;
  const price = availableCreditPrice(pack, options.data?.packs ?? []);
  const availableKey = price?.key;
  const availability = checkoutAvailability(availableKey, quote, session.isError, options.isError);
  const login =
    pack && session.isSuccess && !session.data
      ? loginHref(`/${locale}/checkout/buy?${params}`)
      : undefined;

  const handoffPending = useSiteCheckoutHandoff(
    params.get("failed") === "1" ? "" : intentId,
    quote,
    login,
    options.isFetching ? undefined : availableKey,
    startCheckout,
  );

  if (session.isPending || login || options.isFetching || isOpening || (handoffPending && !isError))
    return <PageLoading />;
  return (
    <main className="route-status">
      <section className="route-status-card">
        <h1>{pack ? t.packNames[pack.id] : t.recharge}</h1>
        {price && (
          <p>
            {t.buyPack(price.credits.toLocaleString(locale))} ·{" "}
            {new Intl.NumberFormat(locale, { style: "currency", currency: "USD" }).format(
              price.amount / 100,
            )}
          </p>
        )}
        {availability && <p role="status">{t[availability]}</p>}
        {checkoutFailed(isError, params, quote, availableKey) && (
          <p role="alert">{t.checkoutFailed}</p>
        )}
        <div className="route-status-actions">
          {availableKey && (
            <Button
              variant="primary"
              onPress={() =>
                startCheckout(availableKey, checkoutRetryKey(params, quote, availableKey))
              }
            >
              {t.openCheckout}
            </Button>
          )}
          <Link href={publicSiteUrl(locale, "#pricing")}>{t.checkoutReturn}</Link>
        </div>
      </section>
    </main>
  );
}

function checkoutFailed(
  isError: boolean,
  params: URLSearchParams,
  quote: string,
  current?: string,
) {
  return isError || (params.get("failed") === "1" && quote === current);
}

function useSiteCheckoutHandoff(
  intentId: string,
  quote: string,
  login: string | undefined,
  availableKey: string | undefined,
  startCheckout: (pack: string, id?: string) => void,
) {
  const navigate = useNavigate();
  const checkedIntent = useRef<string>(undefined);
  const [manualIntent, setManualIntent] = useState<string>();
  useEffect(() => {
    rememberSiteCheckoutIntent(intentId, quote, document.referrer);
    if (login) {
      void navigate(login, { replace: true });
      return;
    }
    if (!intentId || !availableKey || checkedIntent.current === intentId) return;
    checkedIntent.current = intentId;
    if (claimSiteCheckoutIntent(intentId, quote, availableKey)) {
      startCheckout(availableKey, intentId);
    } else {
      // 浏览器存储未提供可续接的购买意图时，显示手动确认。
      setManualIntent(intentId);
    }
  }, [availableKey, intentId, login, navigate, quote, startCheckout]);
  return Boolean(intentId && availableKey === quote && manualIntent !== intentId);
}

function checkoutAvailability(
  current: string | undefined,
  quote: string,
  sessionError: boolean,
  optionsError: boolean,
) {
  if (!current) return sessionError || optionsError ? "packsUnavailable" : "packUnavailable";
  if (quote !== current && checkoutPackSchema.safeParse(quote).success)
    return "checkoutPriceChanged";
}

function useSiteCheckout(returnTo: string) {
  const request = useRef<{ pack: string; key: string } | null>(null);
  const busy = useRef(false);
  const { mutate, isError, isPending, isSuccess } = useMutation({
    mutationFn: ({ pack, key }: { pack: string; key: string }) =>
      createCreditCheckout(pack, key, returnTo),
    onSettled: () => {
      busy.current = false;
    },
    retry: false,
  });
  const startCheckout = useCallback(
    (pack: string, id?: string) => {
      if (busy.current) return;
      busy.current = true;
      if (request.current?.pack !== pack)
        request.current = { pack, key: id ?? crypto.randomUUID() };
      mutate(request.current, { onSuccess: ({ url }) => window.location.replace(url) });
    },
    [mutate],
  );
  return { startCheckout, isError, isOpening: isPending || isSuccess };
}

function availableCreditPrice(
  pack: (typeof creditPacks)[number] | undefined,
  packs: readonly string[],
) {
  if (!pack) return;
  const price = pricedCreditPack(pack, packs.includes(`offer:${pack.id}`));
  if (packs.includes(price.key)) return price;
}
