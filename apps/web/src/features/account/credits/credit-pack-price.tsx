import { animate, inView } from "motion";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";

/** 价格首次进入视口时计数，读屏和减少动态效果模式始终使用最终金额。 */
export function CreditPackPrice({ amount, price }: { amount: number; price: string }) {
  const digits = useRef<HTMLSpanElement>(null);
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    const node = digits.current;
    if (!node || reduceMotion || !window.IntersectionObserver) return;
    let playback: ReturnType<typeof animate> | undefined;
    const stopObserving = inView(node, () => {
      playback = animate(0, amount, {
        duration: 1.1,
        ease: [0.22, 1, 0.36, 1],
        onUpdate: (value) => {
          node.textContent = value.toFixed(2);
        },
      });
    });
    return () => {
      stopObserving();
      playback?.stop();
      node.textContent = amount.toFixed(2);
    };
  }, [amount, reduceMotion]);
  return (
    <strong className="credit-pack-price">
      <span className="visually-hidden">{price} USD</span>
      <span aria-hidden="true">
        <small>{price.slice(0, 1)}</small>
        <span ref={digits}>{amount.toFixed(2)}</span>
      </span>
    </strong>
  );
}
