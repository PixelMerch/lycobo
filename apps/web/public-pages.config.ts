import type { Plugin } from "vite";
import { type LegalBlock, legalPaths, legalSectionId } from "./src/features/legal/legal-document";
import { legalMessages } from "./src/features/legal/legal-messages";
import { privacyMessages } from "./src/features/legal/privacy-messages";
import { publicHomeMessages } from "./src/features/site/public-home-messages";
import type { Locale } from "./src/i18n/locale";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function renderLink(href: string, label: string) {
  return `<a href="${escapeHtml(href)}">${escapeHtml(label)}</a>`;
}

function renderHome(locale: Locale) {
  const home = publicHomeMessages[locale];
  const legal = legalMessages[locale];
  return `<main class="public-page-fallback">
    <img src="/brand/lycobo-focus-icon-192.png" width="48" height="48" alt="" />
    <h1>Lycobo</h1>
    <p>${escapeHtml(home.description)}</p>
    <nav aria-label="${escapeHtml(legal.navigation)}">
      ${renderLink(`/${locale}${legalPaths.privacy}`, legal.names.privacy)}
      ${renderLink(`/${locale}${legalPaths.terms}`, legal.names.terms)}
    </nav>
  </main>`;
}

function renderLegalBlock(block: LegalBlock) {
  if (typeof block === "string") return `<p>${escapeHtml(block)}</p>`;
  if ("href" in block) return `<p>${renderLink(block.href, block.label)}</p>`;
  return `<ul>${block.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
}

function renderPrivacy() {
  const privacy = privacyMessages.en;
  const legal = legalMessages.en;
  const sections = privacy.sections.map(
    (section, index) => `<section aria-labelledby="${legalSectionId("privacy", index)}">
      <h2 id="${legalSectionId("privacy", index)}">${escapeHtml(section.heading)}</h2>
      ${section.blocks.map(renderLegalBlock).join("\n")}
    </section>`,
  );
  return `<main class="public-page-fallback">
    ${renderLink("/en", "Lycobo")}
    <h1>${escapeHtml(privacy.title)}</h1>
    <p>${escapeHtml(legal.updated(privacy.updatedDate))}</p>
    ${privacy.effectiveDate ? `<p>${escapeHtml(legal.effective(privacy.effectiveDate))}</p>` : ""}
    <p>${escapeHtml(privacy.intro)}</p>
    ${sections.join("\n")}
  </main>`;
}

/** 生成可直接阅读的公开页面，并复用构建后应用入口的 JS 与样式资源。 */
export function publicPages(): Plugin {
  return {
    name: "lycobo-public-pages",
    apply: "build",
    generateBundle: {
      order: "post",
      handler(_outputOptions, bundle) {
        const shell = bundle["index.html"];
        if (shell?.type !== "asset" || typeof shell.source !== "string")
          throw new Error("Missing built web entry HTML");
        const loading = /<div class="loading-state"[^>]*><\/div>/;
        if (!loading.test(shell.source)) throw new Error("Missing web loading placeholder");

        const pages = [
          ["en.html", "en", publicHomeMessages.en.title, renderHome("en")],
          ["zh-CN.html", "zh-CN", publicHomeMessages["zh-CN"].title, renderHome("zh-CN")],
          ["en/privacy.html", "en", "Lycobo | Privacy Policy", renderPrivacy()],
        ] as const;
        for (const [fileName, locale, title, markup] of pages) {
          const source = shell.source
            .replace('lang="zh-CN"', `lang="${locale}"`)
            .replace(/<title>[^<]*<\/title>/, () => `<title>${escapeHtml(title)}</title>`)
            .replace(/\s*<meta name="robots" content="noindex,nofollow"\s*\/?\s*>/, "")
            .replace(loading, () => markup);
          this.emitFile({ type: "asset", fileName, source });
        }
      },
    },
  };
}
