import type { ClipboardEvent, RefObject } from "react";
import { useMessages } from "../../i18n/messages";
import { componentsMessages } from "../components-messages";
import { readPrompt } from "./reference-prompt-dom";

/** 带 @ 引用胶囊的富文本提示词输入框。 */
export function RichReferencePrompt({
  editorRef,
  label,
  isRequired,
  countId,
  autoGrow,
  busy,
  readOnly,
  maxLength,
  value,
  composing,
  handleRichInput,
  noteTextPaste,
  onFocus,
}: {
  editorRef: RefObject<HTMLDivElement | null>;
  label: string | undefined;
  isRequired: boolean;
  countId: string | undefined;
  autoGrow: boolean;
  busy: boolean;
  readOnly: boolean;
  maxLength: number;
  value: string;
  composing: RefObject<boolean>;
  handleRichInput: () => void;
  noteTextPaste: ((text: string) => void) | undefined;
  onFocus: (() => void) | undefined;
}) {
  const t = useMessages(componentsMessages);
  function pasteText(event: ClipboardEvent<HTMLDivElement>) {
    event.preventDefault();
    const editor = editorRef.current;
    const selection = window.getSelection();
    if (busy || readOnly || !editor || !selection?.rangeCount) return;
    const range = selection.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) return;
    const text = event.clipboardData
      .getData("text/plain")
      .slice(0, Math.max(0, maxLength - value.length + readPrompt(range.cloneContents()).length));
    range.deleteContents();
    const node = document.createTextNode(text);
    range.insertNode(node);
    range.setStartAfter(node);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    handleRichInput();
    noteTextPaste?.(text);
  }
  return (
    // biome-ignore lint/a11y/useSemanticElements: Native contenteditable is required for atomic image chips, which a textarea cannot render.
    <div
      ref={editorRef}
      role="textbox"
      tabIndex={0}
      aria-label={label ?? t.promptLabel}
      aria-multiline="true"
      aria-required={isRequired || undefined}
      aria-describedby={countId}
      aria-busy={busy || undefined}
      aria-readonly={busy || readOnly || undefined}
      contentEditable={!busy && !readOnly}
      suppressContentEditableWarning
      className="textarea reference-rich-editor"
      data-auto-grow={autoGrow ? "" : undefined}
      onInput={handleRichInput}
      onFocus={onFocus}
      onCompositionStart={() => {
        composing.current = true;
      }}
      onCompositionEnd={() => {
        composing.current = false;
        handleRichInput();
      }}
      onCopy={(event) => {
        const selection = window.getSelection();
        if (!selection?.rangeCount) return;
        event.preventDefault();
        event.clipboardData.setData(
          "text/plain",
          readPrompt(selection.getRangeAt(0).cloneContents()),
        );
      }}
      onCut={(event) => {
        if (busy || readOnly) return;
        const editor = editorRef.current;
        const selection = window.getSelection();
        if (!editor || !selection?.rangeCount) return;
        const range = selection.getRangeAt(0);
        if (!editor.contains(range.commonAncestorContainer)) return;
        event.preventDefault();
        event.clipboardData.setData("text/plain", readPrompt(range.cloneContents()));
        range.deleteContents();
        handleRichInput();
      }}
      onPaste={pasteText}
    />
  );
}
