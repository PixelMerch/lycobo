import { Button, Label, Popover, TextArea, TextField } from "@heroui/react";
import { type ReactNode, type RefObject, useId } from "react";
import { PromptOptimizeActions } from "../../features/generation/references/prompt-optimize-actions";
import type { PromptOptimizeTool } from "../../features/generation/references/prompt-optimizer-client";
import {
  CurrentReferenceMentionOptions,
  ReferenceMentionOptions,
} from "../../features/generation/references/reference-mention-options";
import { usePromptOptimizer } from "../../features/generation/references/use-prompt-optimizer";
import type { ReferenceImage } from "../../features/generation/studio-state";
import "./reference-prompt.css";
import "./mention-motion.css";
import "../studio-control-feedback.css";

import { useMessages } from "../../i18n/messages";
import { componentsMessages } from "../components-messages";
import { mentionMotionStyle } from "./mention-motion";
import type { PromptReference } from "./reference-prompt-dom";
import { RichReferencePrompt } from "./rich-reference-prompt";
import { useReferencePrompt } from "./use-reference-prompt";

function textPasteHandler(
  tool: PromptOptimizeTool | undefined,
  optimizer: ReturnType<typeof usePromptOptimizer>,
) {
  return (text: string) => {
    if (tool && !optimizer.running && text.trim()) optimizer.dismissUndo();
  };
}

type ReferencePromptFieldProps = {
  value: string;
  onChange: (value: string) => void;
  references: readonly PromptReference[];
  className: string;
  label?: string;
  ariaLabel?: string;
  placeholder: string;
  inputRef?: RefObject<HTMLTextAreaElement | null>;
  maxLength?: number;
  maxReferences?: number;
  showCount?: boolean;
  autoGrow?: boolean;
  /** 自动增高时空白输入区的最小高度，默认 100px。 */
  autoGrowMinHeight?: number;
  isRequired?: boolean;
  readOnly?: boolean;
  busy?: boolean;
  rows?: number;
  currentReferencesOnly?: boolean;
  onFocus?: () => void;
  onReferencesInsert?: (images: ReferenceImage[], prompt: string) => void;
  unavailableReferenceIds?: readonly string[] | undefined;
  noteTextPaste?: (text: string) => void;
  children?: ReactNode;
};

/** 带 @ 引用和可选 AI 润色的描述输入，引用指向按顺序排列的参考图。 */
export function ReferencePrompt({
  value,
  onChange,
  maxLength = 9000,
  optimizeTool,
  ...field
}: Omit<ReferencePromptFieldProps, "busy" | "children" | "noteTextPaste"> & {
  /** 为这个工具的描述显示 AI 润色入口。 */
  optimizeTool?: PromptOptimizeTool;
}) {
  const optimizer = usePromptOptimizer({
    value,
    onChange,
    maxLength,
    tool: optimizeTool,
  });
  return (
    <ReferencePromptField
      {...field}
      value={optimizer.preview ?? value}
      onChange={onChange}
      maxLength={maxLength}
      busy={optimizer.running}
      noteTextPaste={textPasteHandler(optimizeTool, optimizer)}
    >
      {optimizeTool && <PromptOptimizeActions optimizer={optimizer} prompt={value} />}
    </ReferencePromptField>
  );
}

/** 在创作表单与局部编辑区域中共用 @ 引用编辑、插入与光标行为。 */
export function ReferencePromptField({
  value,
  onChange,
  references,
  className,
  label,
  ariaLabel,
  placeholder,
  inputRef,
  maxLength = 9000,
  maxReferences = 5,
  showCount = false,
  autoGrow = false,
  autoGrowMinHeight,
  isRequired = false,
  readOnly = false,
  busy = false,
  rows,
  currentReferencesOnly = false,
  onFocus,
  onReferencesInsert,
  unavailableReferenceIds,
  noteTextPaste,
  children,
}: ReferencePromptFieldProps) {
  const t = useMessages(componentsMessages);
  const countId = useId();
  const labelId = useId();
  const editor = useReferencePrompt({
    value,
    onChange,
    references,
    inputRef,
    maxLength,
    maxReferences,
    autoGrow,
    autoGrowMinHeight,
    onReferencesInsert,
  });
  return (
    <>
      <TextField
        isRequired={isRequired}
        className={className}
        {...(label ? {} : { "aria-label": ariaLabel ?? t.promptLabel })}
      >
        {label && (
          <Label>
            <span id={labelId}>{label}</span>
          </Label>
        )}
        <div
          className="prompt-editor"
          style={mentionMotionStyle}
          data-count={showCount ? "" : undefined}
          data-auto-grow={autoGrow ? "" : undefined}
          data-optimizable={children ? "" : undefined}
          data-optimizing={busy ? "" : undefined}
        >
          <PromptInput
            editor={editor}
            label={label ?? ariaLabel}
            isRequired={isRequired}
            countId={showCount ? countId : undefined}
            labelId={label ? labelId : undefined}
            autoGrow={autoGrow}
            busy={busy}
            readOnly={readOnly}
            rows={rows}
            maxLength={maxLength}
            value={value}
            placeholder={placeholder}
            noteTextPaste={noteTextPaste}
            onFocus={onFocus}
          />
          {children}
          {showCount && (
            <PromptCount
              countId={countId}
              length={value.length}
              maxLength={maxLength}
              busy={busy}
              clear={editor.clear}
            />
          )}
        </div>
      </TextField>
      <PromptMentionPopover
        editor={editor}
        references={references}
        maxReferences={maxReferences}
        allowHistory={Boolean(onReferencesInsert)}
        currentOnly={currentReferencesOnly}
        readOnly={readOnly || busy}
        unavailableReferenceIds={unavailableReferenceIds}
      />
    </>
  );
}

function PromptCount({
  countId,
  length,
  maxLength,
  busy,
  clear,
}: {
  countId: string;
  length: number;
  maxLength: number;
  busy: boolean;
  clear: () => void;
}) {
  const t = useMessages(componentsMessages);
  return (
    <div className="prompt-meta">
      {length > 0 && (
        <Button
          variant="ghost"
          size="sm"
          className="prompt-clear"
          aria-label={t.clearPrompt}
          isDisabled={busy}
          onPress={clear}
        >
          {t.clear}
        </Button>
      )}
      <span id={countId} className="prompt-count">
        {length}/{maxLength}
      </span>
    </div>
  );
}

function PromptMentionPopover({
  editor,
  references,
  maxReferences,
  allowHistory,
  currentOnly,
  readOnly,
  unavailableReferenceIds,
}: {
  editor: ReturnType<typeof useReferencePrompt>;
  references: readonly PromptReference[];
  maxReferences: number;
  allowHistory: boolean;
  currentOnly: boolean;
  readOnly: boolean;
  unavailableReferenceIds: readonly string[] | undefined;
}) {
  const t = useMessages(componentsMessages);
  const { mention, anchoredMention, setMention, mentionAnchor, usedIds, insert } = editor;
  const disabledIds = unavailableReferenceIds
    ? new Set([...usedIds, ...unavailableReferenceIds])
    : usedIds;
  return (
    <Popover
      isOpen={!readOnly && mention !== null && anchoredMention === mention.start}
      onOpenChange={(open) => {
        if (!open) setMention(null);
      }}
    >
      <Popover.Content
        triggerRef={mentionAnchor}
        placement="bottom start"
        shouldFlip
        offset={8}
        className="reference-mention-popover"
        style={mentionMotionStyle}
      >
        <Popover.Dialog aria-label={t.insertImage}>
          {currentOnly ? (
            <CurrentReferenceMentionOptions
              references={references}
              usedIds={disabledIds}
              onSelect={insert}
            />
          ) : (
            <ReferenceMentionOptions
              maxReferences={maxReferences}
              references={references}
              usedIds={disabledIds}
              onSelect={insert}
              allowHistory={allowHistory}
            />
          )}
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}

function PromptInput({
  editor,
  label,
  isRequired,
  countId,
  labelId,
  autoGrow,
  busy,
  readOnly,
  rows,
  maxLength,
  value,
  placeholder,
  noteTextPaste,
  onFocus,
}: {
  editor: ReturnType<typeof useReferencePrompt>;
  label: string | undefined;
  isRequired: boolean;
  countId: string | undefined;
  labelId: string | undefined;
  autoGrow: boolean;
  busy: boolean;
  readOnly: boolean;
  rows: number | undefined;
  maxLength: number;
  value: string;
  placeholder: string;
  noteTextPaste: ((text: string) => void) | undefined;
  onFocus: (() => void) | undefined;
}) {
  const t = useMessages(componentsMessages);
  if (editor.hasReferences)
    return (
      <RichReferencePrompt
        editorRef={editor.richRef}
        label={label}
        isRequired={isRequired}
        countId={countId}
        autoGrow={autoGrow}
        busy={busy}
        readOnly={readOnly}
        maxLength={maxLength}
        value={value}
        composing={editor.composing}
        handleRichInput={editor.handleRichInput}
        noteTextPaste={noteTextPaste}
        onFocus={onFocus}
      />
    );
  return (
    <TextArea
      ref={editor.ref}
      aria-label={label ?? t.promptLabel}
      aria-labelledby={labelId}
      aria-describedby={countId}
      aria-busy={busy || undefined}
      readOnly={busy || readOnly}
      rows={rows}
      {...(onFocus ? { onFocus } : {})}
      value={value}
      onPaste={(event) => noteTextPaste?.(event.clipboardData.getData("text/plain"))}
      onChange={editor.handleTextChange}
      onCompositionStart={editor.beginComposition}
      onCompositionEnd={editor.endTextComposition}
      placeholder={placeholder}
      maxLength={maxLength}
      data-auto-grow={autoGrow ? "" : undefined}
    />
  );
}
