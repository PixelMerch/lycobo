import { creditPacks, imageUnitCredits } from "@lycoboai/contracts";
import { cnyPerUsdEstimate, creditPackDisplay } from "@lycoboai/site-content";
import { type PointerEvent, useEffect } from "react";
import { useLocale } from "../../../i18n/locale-store";
import { useMessages } from "../../../i18n/messages";
import { ImageApiError } from "../../generation/image-request";
import { useCheckoutOptions, useCreditCheckout, useWallet } from "../wallet-client";
import { CheckoutAction } from "./checkout-action";
import { CreditOffer, useCreditOffer } from "./credit-offer";
import { CreditPackPrice } from "./credit-pack-price";
import { CreditPackSkeleton } from "./credit-pack-skeleton";
import { creditsMessages } from "./credits-messages";

const featuredPacks: Partial<
  Record<(typeof creditPacks)[number]["id"], "recommended" | "best-rate">
> = { production: "recommended", bulk: "best-rate" };

/** 用卡片局部坐标定位悬停高光，触屏和减少动态效果模式跳过更新。 */
function moveSpotlight(event: PointerEvent<HTMLDivElement>) {
  if (
    event.pointerType !== "mouse" ||
    !window.matchMedia(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
    ).matches
  )
    return;
  const card = event.currentTarget;
  const bounds = card.getBoundingClientRect();
  card.style.setProperty("--spot-x", `${event.clientX - bounds.left}px`);
  card.style.setProperty("--spot-y", `${event.clientY - bounds.top}px`);
}

/** 展示积分包、出图估算、推荐档位与对应的在线购买入口。 */
export function CreditPacks() {
  const t = useMessages(creditsMessages);
  const wallet = useWallet();
  const {
    data: checkoutOptions,
    isLoading: loadingOptions,
    refetch,
    isError,
  } = useCheckoutOptions();
  const checkout = useCreditCheckout();
  const locale = useLocale();
  const offer = useCreditOffer(checkoutOptions?.offerEnd);
  const expiredOptions =
    !offer.includeOffer && checkoutOptions?.packs.some((key) => key.startsWith("offer:"));
  // 弹框跨过活动截止时间时，重新读取渠道已配置的常规档位。
  useEffect(() => {
    if (expiredOptions) void refetch();
  }, [expiredOptions, refetch]);
  if (loadingOptions) return <CreditPackSkeleton />;
  const unit = wallet.data?.unitCredits ?? imageUnitCredits;
  const packs = creditPacks.map((pack) => {
    const display = creditPackDisplay(pack, locale, unit, offer.includeOffer);
    const selected = checkout.variables === display.checkoutKey;
    const error = selected ? checkout.error : null;
    return {
      id: pack.id,
      featured: featuredPacks[pack.id],
      display,
      hasBonus: offer.includeOffer && pack.bonusCredits > 0,
      canBuy: checkoutOptions?.packs.includes(display.checkoutKey) === true,
      pending: checkout.isOpening && selected,
      checkoutUrl: selected ? checkout.url : undefined,
      errorMessage: error instanceof ImageApiError ? error.message : error && t.checkoutFailed,
    };
  });
  const maxSaving = Math.max(1, ...packs.map(({ display }) => display.savingsPercent ?? 0));
  return (
    <>
      {isError && (
        <p className="credit-recharge-note" role="alert">
          {t.packsUnavailable}
        </p>
      )}
      {offer.includeOffer && <CreditOffer seconds={offer.seconds} />}
      <section aria-label={t.packs}>
        <ul className="credit-pack-grid">
          {packs.map(
            ({ id, featured, display, hasBonus, canBuy, pending, checkoutUrl, errorMessage }) => (
              <li key={id} className="credit-pack" data-pack={id} data-featured={featured}>
                <div
                  className="credit-pack-surface"
                  data-pricing-highlight={featured}
                  onPointerMove={moveSpotlight}
                >
                  <div className="credit-pack-intro">
                    <div className="credit-pack-title">
                      <h2>{t.packNames[id]}</h2>
                      {featured && (
                        <span className="credit-pack-recommendation">
                          {featured === "recommended" ? t.recommendedPack : t.bulkPack}
                        </span>
                      )}
                    </div>
                    <p className="credit-pack-description">{t.packDescriptions[id]}</p>
                  </div>
                  <div className="credit-pack-amount">
                    <div className="credit-pack-prices">
                      <CreditPackPrice amount={display.amount} price={display.price} />
                      {offer.includeOffer && (
                        <s className="credit-pack-regular">
                          <span className="visually-hidden">{t.regularPrice}</span>
                          {display.regularPrice}
                        </s>
                      )}
                    </div>
                    <div className="credit-pack-credits">
                      <strong>
                        {display.credits} {t.creditUnits}
                      </strong>
                      {hasBonus && <span>{t.bonusCredits(display.bonus, display.bonusRate)}</span>}
                    </div>
                  </div>
                  <div className="credit-pack-estimate">
                    <span>{t.aboutImages(display.images)}</span>
                    {display.imageRate !== null && display.cnyImageRate !== null && (
                      <span>{t.perImage(display.imageRate, display.cnyImageRate)}</span>
                    )}
                  </div>
                  {display.savingsPercent !== null && (
                    <div className="credit-pack-saving">
                      <meter
                        aria-hidden="true"
                        min={0}
                        max={maxSaving}
                        value={Math.max(0, display.savingsPercent)}
                      />
                      <span>
                        {id === "trial" ? t.trialRate : t.savings(display.savingsPercent)}
                      </span>
                    </div>
                  )}
                  <div className="credit-pack-buy-area">
                    <CheckoutAction
                      url={checkoutUrl}
                      focus={checkout.focusCheckout}
                      label={t.buyPack(display.credits)}
                      buy={canBuy ? t.buyNow : t.packUnavailable}
                      pending={pending}
                      disabled={!pending && (!canBuy || checkout.isOpening)}
                      onBuy={() => checkout.buy(display.checkoutKey)}
                    />
                    {errorMessage && (
                      <p className="credit-pack-error" role="alert">
                        {errorMessage}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            ),
          )}
        </ul>
        <p className="credit-recharge-note">
          {t.rechargeNote(unit, cnyPerUsdEstimate, offer.includeOffer)}
        </p>
      </section>
    </>
  );
}
