import { animate } from "motion";
import { type RefObject, useCallback, useLayoutEffect, useRef } from "react";
import { useMotionEnabled } from "../navigation-motion/motion";

type RowPosition = {
  id: string;
  element: HTMLTableRowElement;
  top: number;
  height: number;
};
const transition = { duration: 0.18, ease: [0.22, 1, 0.36, 1] as const };

function readScrollDelta(container: HTMLDivElement | null, baselineTop: number) {
  return (
    (container?.querySelector('[role="grid"]')?.getBoundingClientRect().top ?? baselineTop) -
    baselineTop
  );
}

function findNearestRowIndex(
  rows: RowPosition[],
  scrollDelta: number,
  clientY: number,
  fallback: number,
) {
  let target = fallback;
  let distance = Number.POSITIVE_INFINITY;
  rows.forEach((row, index) => {
    const next = Math.abs(row.top + scrollDelta + row.height / 2 - clientY);
    if (next < distance) {
      distance = next;
      target = index;
    }
  });
  return target;
}

function captureRowPositions(
  rows: HTMLTableRowElement[],
  stop: (element: HTMLElement) => void,
): RowPosition[] {
  return rows.map((element) => {
    stop(element);
    element.style.transform = "";
    const rect = element.getBoundingClientRect();
    return { id: element.dataset.modelId ?? "", element, top: rect.top, height: rect.height };
  });
}

function applyRowPreview(
  rows: RowPosition[],
  order: string[],
  move: (element: HTMLElement, y: number) => void,
) {
  order.forEach((key, index) => {
    const row = rows.find((item) => item.id === key);
    const slot = rows[index];
    if (row && slot) move(row.element, slot.top - row.top);
  });
}

function resolveDropTarget(
  rows: RowPosition[],
  id: string,
  scrollDelta: number,
  clientY: number,
  isValid: (target: { type: "item"; key: string; dropPosition: "before" | "after" }) => boolean,
) {
  const source = rows.findIndex((row) => row.id === id);
  if (source < 0) return null;
  const target = findNearestRowIndex(rows, scrollDelta, clientY, source);
  const row = rows[target];
  if (!row || source === target) return null;
  const result = {
    type: "item" as const,
    key: row.id,
    dropPosition: source > target ? ("before" as const) : ("after" as const),
  };
  return isValid(result) ? result : null;
}

function settleRowLayout(
  rows: HTMLTableRowElement[],
  ids: Set<string>,
  previousLayout: Map<string, number>,
  enabled: boolean,
  stop: (element: HTMLElement) => void,
  animations: Map<HTMLElement, ReturnType<typeof animate>>,
) {
  const next = new Map<string, number>();
  for (const element of rows) {
    const id = element.dataset.modelId;
    if (!id || !ids.has(id)) continue;
    const top = element.offsetTop;
    next.set(id, top);
    const previous = previousLayout.get(id);
    stop(element);
    element.style.transform = "";
    if (enabled && previous !== undefined && previous !== top) {
      animations.set(
        element,
        animate(
          element,
          { transform: [`translateY(${previous - top}px)`, "translateY(0px)"] },
          transition,
        ),
      );
    }
  }
  return next;
}

/** 在拖放时预览目录行的位置，保留原有表格节点。 */
export function useCatalogRowMotion(ref: RefObject<HTMLDivElement | null>, signature: string) {
  const enabled = useMotionEnabled();
  const positions = useRef<RowPosition[]>([]);
  const gridTop = useRef(0);
  const layout = useRef(new Map<string, number>());
  const preview = useRef<string[]>([]);
  const animations = useRef(new Map<HTMLElement, ReturnType<typeof animate>>());
  const elements = useCallback(
    () => [...(ref.current?.querySelectorAll<HTMLTableRowElement>("tr[data-model-id]") ?? [])],
    [ref],
  );
  const stop = useCallback((element: HTMLElement) => {
    animations.current.get(element)?.stop();
    animations.current.delete(element);
  }, []);
  const move = (element: HTMLElement, y: number) => {
    stop(element);
    if (enabled)
      animations.current.set(
        element,
        animate(element, { transform: `translateY(${y}px)` }, transition),
      );
    else element.style.transform = `translateY(${y}px)`;
  };
  useLayoutEffect(() => {
    layout.current = settleRowLayout(
      elements(),
      new Set(signature.split("|")),
      layout.current,
      enabled,
      stop,
      animations.current,
    );
    positions.current = [];
    preview.current = [];
  }, [signature, enabled, elements, stop]);
  useLayoutEffect(
    () => () => {
      for (const [element, playback] of animations.current) {
        playback.stop();
        element.style.transform = "";
      }
      animations.current.clear();
    },
    [],
  );
  return {
    begin() {
      positions.current = captureRowPositions(elements(), stop);
      gridTop.current =
        ref.current?.querySelector('[role="grid"]')?.getBoundingClientRect().top ?? 0;
      preview.current = positions.current.map((row) => row.id);
    },
    hover(id: string, clientY: number) {
      const rows = positions.current;
      if (!rows.length || !rows.some((row) => row.id === id)) return null;
      const target = findNearestRowIndex(
        rows,
        readScrollDelta(ref.current, gridTop.current),
        clientY,
        0,
      );
      const order = rows.map((row) => row.id).filter((key) => key !== id);
      order.splice(target, 0, id);
      if (order.join("|") === preview.current.join("|")) return order;
      preview.current = order;
      applyRowPreview(rows, order, move);
      return order;
    },
    dropTarget(
      id: string,
      clientY: number,
      isValid: (target: { type: "item"; key: string; dropPosition: "before" | "after" }) => boolean,
    ) {
      return resolveDropTarget(
        positions.current,
        id,
        readScrollDelta(ref.current, gridTop.current),
        clientY,
        isValid,
      );
    },
    finish(commit: boolean) {
      const scrollDelta = readScrollDelta(ref.current, gridTop.current);
      for (const row of positions.current) {
        const visualOffset = row.element.getBoundingClientRect().top - row.top - scrollDelta;
        layout.current.set(row.id, row.element.offsetTop + (commit ? visualOffset : 0));
        stop(row.element);
        if (commit) continue;
        if (visualOffset && enabled) move(row.element, 0);
        else row.element.style.transform = "";
      }
      // 在 React 提交新顺序前保持预览，避免瞬间跳回原位。
      if (!commit) {
        positions.current = [];
        preview.current = [];
      }
    },
  };
}
