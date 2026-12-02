---
name: ecommerce-landing
description: Design, build, review, or polish Lycobo's e-commerce product-image SaaS landing pages (the Astro site in apps/site and landing surfaces in apps/web). Use for hero, product-proof, workflow, facts, gallery, pricing, FAQ, closing CTA, and footer sections, including rich scroll motion such as card fly-in, parallax, glow, spotlight, count-up, and text reveals. Supports --review, --polish, --plan, and section filters like --hero-only. Excludes ordinary workspace UI and backend changes.
---

# E-commerce Landing

Lycobo sells AI product photography to Taobao, Douyin Shop, Shopify and cross-border merchants. The landing page should feel like a polished, premium SaaS product: real product imagery up front, confident typography, and expressive but purposeful motion. Read [motion recipes](references/motion.md) before adding or changing animation.

## Modes

- Default: implement the requested sections directly, then verify visually and report.
- `--plan`: propose layout, tokens, and motion for the requested scope and wait for approval before coding.
- `--review`: inspect the existing page and code, list concrete issues with file locations and proposed fixes; do not edit.
- `--polish`: limit changes to spacing, typography, and motion timing; keep structure, imagery, copy, and logic.
- `--hero-only`, `--pricing-only`, `--footer-only`, etc.: restrict work to that section.

The user's current request defines the scope. A section the user asks to preserve keeps its markup and motion.

## Project integration

1. Read [root rules](../../../AGENTS.md), [Web rules](../../../apps/web/AGENTS.md), [DESIGN.md](../../../DESIGN.md) and the relevant implementation first. Follow their Git, localization, accessibility and verification rules. The DESIGN.md section「官网落地页（apps/site）」is the approved spec for section order, backgrounds, cards and product scope; it overrides this skill. Do not add sections, tabs, coming-soon features or new background colors without explicit user approval.
2. Stack: `apps/site` is Astro with no React; use the framework-agnostic `motion` package (`animate`, `inView`, `scroll`, `stagger`) in `<script>` modules. `apps/web` is React/Vite with HeroUI; use `motion/react`. React Bits components are design references — port their effect into the local stack instead of adding a second UI system. Pin any new dependency to the version already in the lockfile when possible.
3. Keep one component per section and section styles in their own stylesheet. Respect the code-quality limits (CSS ≤ 500 lines, code ≤ 400 lines per file, no descending-specificity selectors).
4. Copy lives in the locale catalogs (`apps/site/src/home-content.ts`, `site-pages.ts`, or Web message catalogs) in both English and Simplified Chinese. Split headings into words with the shared `split-words.astro` (Intl.Segmenter) so Chinese and English animate correctly.
5. Use real product imagery from project assets. Proof sections show the same identifiable product before and after. Generate new images only through the sibling `gen-image` CLI and only when authorized.
6. Tie every claim to an actual capability. Numbers come from contracts (tool count, resolutions, credit cost), not hard-coded marketing figures. Do not invent APIs, platform integrations, copyright guarantees, savings figures, or speed claims.

## Visual language

- Base: dark page `#121212`, lime `#cbfd6f` primary, mint `#9aefd7` accent, ink `#141812` on light surfaces. Only the hero and the scroll-expanding workflow panel (lime → mint-ice) use full color surfaces; every other section sits on the dark page. Soft lime glows are on-brand; avoid off-palette hues (blue-purple, magenta).
- Hierarchy: large tight headings (weight ~620, letter-spacing about −0.035em in English, −0.02em in Chinese), muted 15–18px supporting text, one primary action per block plus at most one secondary.
- Surfaces: rounded panels (20–32px), 1px translucent borders, subtle grid or dot textures masked toward the edges, layered card shadows for floating imagery. Glass pills for captions and labels over photos.
- Imagery is the hero. Prefer overlapping, slightly rotated product cards over uniform card grids. Feature cards are fine when each carries real content (a number, an image, an action).

## Motion system

Motion is encouraged and should make the page feel alive and premium:

- **Card fly-in**: product cards slide, scale and fade into place, scroll-linked so they reverse on scroll-up.
- **Parallax**: floating thumbnails, background layers and the footer wordmark move at different speeds.
- **Glow**: lime glows behind hero imagery, spotlight that follows the pointer, rotating conic border beams, shine sweeps on primary buttons, hover glow on CTAs.
- **Text**: blur/rise word reveals for headings, scroll-linked word brightening for statements, count-up for figures.
- **Interaction**: before/after scrub on comparison images, hover underline slides, arrow nudges, subtle hover lift on cards.

Guardrails:

1. Respect `prefers-reduced-motion`: skip JS motion entirely and stop infinite CSS animations; content must be fully visible without animation.
2. Never hide content without JS. Set initial hidden states only under `[data-motion]`, which the motion script adds to `<html>` after it loads.
3. Animate `transform`, `opacity`, `filter` and `clip-path`; avoid layout properties except small elements. Use CSS `translate`/`rotate` for resting poses so `transform` stays free for motion.
4. Entrances play once; scroll-linked effects scrub both ways. Ambient loops stay slow (≥ 6s) and low contrast.
5. Pointer effects only under `(hover: hover)`. Give lazy images explicit `width`/`height` to avoid layout shift that breaks scroll offsets.
6. Keep motion code in one script per surface (for the site: `home-motion.astro`), with one small function per effect.

## Verification

- Run `pnpm check` and `git diff --check`; for the site also `pnpm --filter @lycoboai/site typecheck` and `build`.
- Inspect screenshots at desktop (1440) and mobile (390) in both languages, scrolled to each changed section. Report states not captured (hover, mid-animation, reduced motion).
- If the Docker site container is used, tell the user to rebuild it after dependency changes.
