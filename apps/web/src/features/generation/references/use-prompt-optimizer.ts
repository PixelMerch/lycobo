import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { toast } from "../../../lib/toast";
import { useRequireLogin } from "../../auth/login-prompt";
import { refreshWithoutRealtime } from "../../realtime/availability";
import { hasPromptDescription } from "./prompt-description";
import {
  PromptOptimizeRejected,
  type PromptOptimizeTool,
  promptOptimizeFailure,
  requestPromptOptimization,
} from "./prompt-optimizer-client";

type Attempt = { original: string; key: string; tool: PromptOptimizeTool };

function optimizationKey(attempt: Attempt | null, original: string, tool: PromptOptimizeTool) {
  return attempt?.original === original && attempt.tool === tool
    ? attempt.key
    : crypto.randomUUID();
}

/** 流式预览提示词润色，只有完整结果生效，停止或失败时保留原稿。 */
export function usePromptOptimizer({
  value,
  onChange,
  maxLength,
  tool,
  disabled = false,
}: {
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  tool: PromptOptimizeTool | undefined;
  disabled?: boolean;
}) {
  const client = useQueryClient();
  const requireLogin = useRequireLogin();
  const [running, setRunning] = useState(false);
  const [preview, setPreview] = useState<string>();
  const retry = useRef<Attempt | null>(null);
  const [revision, setRevision] = useState<{ original: string; optimized: string } | null>(null);
  const controller = useRef<AbortController | null>(null);
  const latest = useRef({ value, tool, disabled, onChange });
  const canStart = !!tool && !running && !disabled && hasPromptDescription(value);
  useLayoutEffect(() => {
    latest.current = { value, tool, disabled, onChange };
  }, [value, tool, disabled, onChange]);
  useEffect(() => () => controller.current?.abort(), []);
  useEffect(() => {
    const attempt = retry.current;
    if (attempt && (attempt.original !== value || attempt.tool !== tool))
      controller.current?.abort();
  }, [tool, value]);
  function applyResult(original: string, optimized: string, requestedTool: PromptOptimizeTool) {
    // 区域外的草稿可能在等待时发生变化，用最新回调写回当前区域。
    const current = latest.current;
    if (current.value !== original || current.tool !== requestedTool || current.disabled) return;
    current.onChange(optimized);
    setRevision({ original, optimized });
  }
  async function start() {
    if (!tool || !canStart || controller.current || !requireLogin()) return;
    const abort = new AbortController();
    const original = value;
    let preview = "";
    const key = optimizationKey(retry.current, original, tool);
    retry.current = { original, tool, key };
    controller.current = abort;
    setRunning(true);
    setRevision(null);
    try {
      const text = await requestPromptOptimization({
        prompt: original,
        tool,
        signal: abort.signal,
        key,
        onText: (text) => {
          preview = (preview + text).slice(0, maxLength);
          if (!abort.signal.aborted) setPreview(preview);
        },
      });
      abort.signal.throwIfAborted();
      const optimized = text.slice(0, maxLength);
      if (!optimized) throw new Error("EMPTY");
      retry.current = null;
      applyResult(original, optimized, tool);
    } catch (error) {
      if (error instanceof PromptOptimizeRejected) retry.current = null;
      if (!abort.signal.aborted) toast.danger(promptOptimizeFailure(error));
    } finally {
      refreshWithoutRealtime(client, "wallet", "wallet-entries");
      setPreview(undefined);
      controller.current = null;
      setRunning(false);
    }
  }
  return {
    running,
    preview,
    canStart,
    // 仅撤销优化结果，保留用户之后手动修改的内容。
    canUndo: !running && !disabled && revision?.optimized === value,
    start: () => void start(),
    stop: () => controller.current?.abort(),
    dismissUndo: () => setRevision(null),
    undo: () => {
      if (revision) onChange(revision.original);
      setRevision(null);
    },
  };
}
