import { componentsMessages } from "../components/components-messages";
import { useMessages } from "../i18n/messages";

/** 沿用首屏的深色底等待路由和会话就绪，同时提供无障碍加载状态。 */
export function PageLoading() {
  const t = useMessages(componentsMessages);
  return <div className="loading-state" role="status" aria-busy="true" aria-label={t.loading} />;
}
