import { toast } from "@heroui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type DragEvent, type PointerEvent, useRef, useState } from "react";
import { useDragAndDrop } from "react-aria-components";
import { managementRequest, type Settings } from "./client";
import { useCatalogRowMotion } from "./use-catalog-row-motion";

function mergeOrder(catalog: Settings["catalog"], ids: string[]) {
  const selected = new Set(ids);
  const byId = new Map(catalog.map((row) => [row.id, row]));
  let index = 0;
  return catalog.map((row) => (selected.has(row.id) ? (byId.get(ids[index++] ?? "") ?? row) : row));
}

function computeReorderedIds(
  rows: Settings["catalog"],
  keys: Set<unknown>,
  targetKey: unknown,
  dropPosition: "before" | "after" | "on",
) {
  if (keys.has(targetKey)) return null;
  const moving = rows.filter((row) => keys.has(row.id));
  const remaining = rows.filter((row) => !keys.has(row.id));
  const target = remaining.findIndex((row) => row.id === targetKey);
  if (target < 0) return null;
  remaining.splice(target + (dropPosition === "after" ? 1 : 0), 0, ...moving);
  return remaining.map((row) => row.id);
}

function useCatalogReorderMutation(onFinish: (commit: boolean) => void) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => managementRequest("model-management/catalog/reorder", { ids }),
    onMutate: async (ids) => {
      await client.cancelQueries({ queryKey: ["model-services"] });
      const snapshot = client.getQueryData<Settings>(["model-services"]);
      onFinish(true);
      if (snapshot)
        client.setQueryData<Settings>(["model-services"], {
          ...snapshot,
          catalog: mergeOrder(snapshot.catalog, ids),
        });
      return { snapshot };
    },
    onError: (_error, _ids, context) => {
      onFinish(false);
      if (context?.snapshot) client.setQueryData(["model-services"], context.snapshot);
    },
    onSuccess: () => toast.success("模型顺序已保存"),
    onSettled: () => client.invalidateQueries({ queryKey: ["model-services"] }),
  });
}

/** 为模型目录排序组合拖放与保存状态。 */
export function useCatalogReorder(rows: Settings["catalog"], enabled: boolean) {
  const tableRef = useRef<HTMLDivElement>(null);
  const active = useRef<string | null>(null);
  const handleArmed = useRef(false);
  const pendingOrder = useRef<string[] | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [pointerInput, setPointerInput] = useState(true);
  const rowMotion = useCatalogRowMotion(tableRef, rows.map((row) => row.id).join("|"));
  const mutation = useCatalogReorderMutation((commit) => rowMotion.finish(commit));
  const { dragAndDropHooks } = useDragAndDrop({
    // 拖放结束前保留交互，确保 React Aria 清理拖动状态。
    isDisabled: !enabled,
    getAllowedDropOperations: () => (mutation.isPending ? [] : ["move"]),
    getItems: (keys) =>
      [...keys].map((key) => ({
        "text/plain": rows.find((row) => row.id === key)?.name ?? String(key),
      })),
    dropTargetDelegate: {
      getDropTargetFromPoint(_x, y, isValid) {
        if (!active.current) return null;
        const top =
          tableRef.current?.querySelector('[role="grid"]')?.getBoundingClientRect().top ?? 0;
        return rowMotion.dropTarget(active.current, top + y, isValid);
      },
    },
    renderDragPreview: (items) => (
      <div className="model-drag-preview">{String(items[0]?.["text/plain"] ?? "移动模型")}</div>
    ),
    renderDropIndicator: () => <></>,
    onDragStart: (event) => {
      if (mutation.isPending) return;
      const id = String([...event.keys][0]);
      active.current = id;
      pendingOrder.current = null;
      setDraggingId(id);
      rowMotion.begin();
    },
    onDragMove: (event) => {
      if (!active.current || mutation.isPending || event.y <= 0) return;
      const ids = rowMotion.hover(active.current, event.y);
      if (ids) pendingOrder.current = ids;
    },
    onReorder: (event) => {
      if (!enabled || mutation.isPending || pendingOrder.current) return;
      const next = computeReorderedIds(
        rows,
        event.keys,
        event.target.key,
        event.target.dropPosition,
      );
      if (next) pendingOrder.current = next;
    },
    onDragEnd: (event) => {
      handleArmed.current = false;
      const ids = pendingOrder.current;
      active.current = null;
      pendingOrder.current = null;
      setDraggingId(null);
      const changed = ids?.some((id, index) => id !== rows[index]?.id);
      if (ids && changed && event.isInternal && event.dropOperation !== "cancel") {
        // 等待浏览器结束拖放，再提交乐观的列表更新。
        requestAnimationFrame(() => mutation.mutate(ids));
      } else rowMotion.finish(false);
    },
  });
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!enabled) return;
    setPointerInput(true);
    const handle =
      event.target instanceof Element ? event.target.closest(".model-drag-handle-area") : null;
    handleArmed.current = !!handle && enabled && !mutation.isPending;
    const source = handle?.closest("tr[data-model-id]");
    // 只允许从手柄启动行拖放，保留其他位置的文本选择。
    tableRef.current?.querySelectorAll<HTMLTableRowElement>("tr[data-model-id]").forEach((row) => {
      row.draggable = handleArmed.current && row === source;
    });
  };
  const onDragStartCapture = (event: DragEvent<HTMLDivElement>) => {
    if (enabled && !handleArmed.current) {
      event.preventDefault();
      event.stopPropagation();
    }
  };
  const onDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (!active.current || mutation.isPending) return;
    const ids = rowMotion.hover(active.current, event.clientY);
    if (ids) pendingOrder.current = ids;
  };
  const moveBy = (id: string, offset: number) => {
    if (!enabled || mutation.isPending) return;
    const index = rows.findIndex((row) => row.id === id);
    const target = index + offset;
    if (index < 0 || target < 0 || target >= rows.length) return;
    const ids = rows.map((row) => row.id);
    ids.splice(index, 1);
    ids.splice(target, 0, id);
    mutation.mutate(ids);
  };
  return {
    tableRef,
    onPointerDown,
    onDragStartCapture,
    dragAndDropHooks,
    onDragOver,
    draggingId,
    pointerInput,
    setPointerInput,
    moveBy,
    isPending: mutation.isPending,
  };
}
