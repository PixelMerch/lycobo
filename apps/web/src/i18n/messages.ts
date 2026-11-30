import { currentLocale, useLocale } from "./locale-store";
import type { MessageCatalog } from "./message-catalog";

export { defineMessages, type MessageCatalog } from "./message-catalog";

/** 组件里读取当前语言的文案，切换语言后自动重新渲染。 */
export function useMessages<T>(catalog: MessageCatalog<T>): T {
  return catalog[useLocale()];
}

/** 组件之外（请求、错误、通知）读取调用这一刻的语言的文案。 */
export function currentMessages<T>(catalog: MessageCatalog<T>): T {
  return catalog[currentLocale()];
}
