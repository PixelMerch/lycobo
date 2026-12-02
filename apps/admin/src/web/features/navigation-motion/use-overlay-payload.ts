import { useCallback, useState } from "react";

/** 在 React Aria 退出动画结束前保留当前内容。 */
/** 在弹层退出动画期间保留表单数据。 */
export function useOverlayPayload<T>() {
  const [state, setState] = useState<{
    value: T | null;
    isOpen: boolean;
    revision: number;
  }>({ value: null, isOpen: false, revision: 0 });
  const setValue = useCallback((value: T | null) => {
    setState((previous) =>
      value === null
        ? { ...previous, isOpen: false }
        : { value, isOpen: true, revision: previous.revision + 1 },
    );
  }, []);
  return { ...state, setValue };
}
