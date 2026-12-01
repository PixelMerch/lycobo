import { useEffect, useState } from "react";

/** 持续等待时才显示加载反馈。 */
/** 延迟显示短暂操作的加载反馈。 */
export function useDelayedFeedback(pending = true, navigationKey = "page") {
  const [visibleKey, setVisibleKey] = useState<string | null>(null);
  useEffect(() => {
    if (!pending) {
      setVisibleKey(null);
      return;
    }
    const timer = window.setTimeout(() => setVisibleKey(navigationKey), 200);
    return () => window.clearTimeout(timer);
  }, [pending, navigationKey]);
  return pending && visibleKey === navigationKey;
}
