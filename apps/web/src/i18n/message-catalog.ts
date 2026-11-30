import type { Locale } from "./locale";

/** 一组界面文案：每种语言一份，结构完全相同。 */
export type MessageCatalog<T> = Record<Locale, T>;

/** 以中文版约束英文文案的结构，允许在构建时读取文案。 */
export function defineMessages<T>(catalog: { "zh-CN": T; en: NoInfer<T> }): MessageCatalog<T> {
  return catalog;
}
