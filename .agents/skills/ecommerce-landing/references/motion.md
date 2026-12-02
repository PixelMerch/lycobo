# Motion recipes

Reference implementation: `apps/site/src/components/home-motion.astro` and `apps/site/src/styles/home-sections.css`. Reuse these patterns before inventing new ones.

## Setup (Astro site)

```ts
import { animate, inView, scroll, stagger } from "motion";
const ease = [0.22, 1, 0.36, 1] as const;
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.documentElement.setAttribute("data-motion", "");
  // bind effects…
}
```

```css
[data-motion] [data-fade-up],
[data-motion] [data-blur-words] .split-word { opacity: 0; }
```

In React (`apps/web`) use `motion/react` with `useReducedMotion`, `whileInView` + `viewport={{ once: true }}`, and `useScroll`/`useTransform` for scroll-linked values.

## Recipes

| Effect | How |
| --- | --- |
| Card fly-in (scroll-linked) | `scroll(animate(card, { x: [90, 0], y: [50, 0], scale: [0.88, 1], opacity: [0, 1] }, { ease: "linear" }), { target: board, offset: ["start 0.9", "start 0.3"] })`. Stagger cards by shifting offsets. Resting rotation via CSS `rotate`. |
| Fade up | `inView(el, () => animate(el, { opacity: [0, 1], y: [24, 0] }, { duration: 0.7, delay, ease }), { amount: 0.3 })`; delay = sibling index × 0.08. |
| Blur word reveal (React Bits BlurText) | Animate `.split-word` spans: `{ opacity: [0, 1], filter: ["blur(12px)", "blur(0px)"], y: [18, 0] }`, `delay: stagger(0.06)`. |
| Scroll word brightening (ScrollReveal) | `scroll(progress => words.forEach((w, i) => w.style.opacity = …), { target: p, offset: ["start 0.9", "end 0.55"] })`, dim floor 0.16. |
| Count-up (CountUp) | Server renders the real value; script resets to 0 and runs `animate(0, target, { duration: 1.6, onUpdate })` on view. |
| Parallax | `scroll(animate(img, { y: [70, -70] }, { ease: "linear" }), { target: section, offset: ["start end", "end start"] })`; alternate direction per item. |
| Spotlight (SpotlightCard) | `pointermove` sets `--spot-x/--spot-y/--spot-o`; `::after` radial-gradient lime at ~12% alpha, `z-index: -1` inside an isolated host. |
| Border beam | `@property --angle` + `conic-gradient(from var(--angle), transparent 0 68%, lime, mint, transparent)` on a masked 1px `::before`, rotate over 7s. |
| Shine button | `::after` diagonal white gradient translating −120% → 120%, keyframes idle for ~60% of a 4.8s loop. |
| Glow | Layered `box-shadow: 0 0 70px -20px #cbfd6f40` on hero cards; lime blurred blobs (`filter: blur(100px)`, opacity ≤ 0.15) drifting 18–22s. |
| Before/after scan | Overlay the original image with `clip-path: inset(0 0 0 X%)` and a 2px lime line at `left: X%`; animate X 0 → 100 on view, then follow the pointer on hover. |

## Timing

- Entrances 0.6–0.9s, ease `[0.22, 1, 0.36, 1]`; reveal wipes 1.5–1.8s, ease `[0.65, 0, 0.35, 1]`.
- Hover transitions 250–400ms. Ambient loops 6–22s.
