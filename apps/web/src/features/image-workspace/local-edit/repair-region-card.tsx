import { Button } from "@heroui/react";
import { localEditPromptLimit } from "@lycoboai/contracts";
import { IconTrash } from "@tabler/icons-react";
import { useLayoutEffect } from "react";
import { ReferencePromptField } from "../../../components/reference-prompt/reference-prompt";
import { UiIcon } from "../../../components/ui-icon";
import { useMessages } from "../../../i18n/messages";
import { PromptOptimizeActions } from "../../generation/references/prompt-optimize-actions";
import { ReferencePicker } from "../../generation/references/reference-picker";
import { usePromptOptimizer } from "../../generation/references/use-prompt-optimizer";
import type { ReferenceImage } from "../../generation/studio-state";
import { imageWorkspaceMessages } from "../image-workspace-messages";
import type { RepairRegion } from "./local-repair-state";

/** 编辑和优化单个区域的提示词，并管理该区域自己的参考图。 */
export function RepairRegionCard({
  region,
  number,
  sourceId,
  selected,
  locked,
  showReferences,
  referenceLimit,
  referencesDisabled,
  optimizationDisabled,
  onOptimizationChange,
  onSelect,
  onRemove,
  onPrompt,
  onReferencesChange,
  onReadingChange,
}: {
  region: RepairRegion;
  number: number;
  sourceId: string;
  selected: boolean;
  locked: boolean;
  showReferences: boolean;
  referenceLimit: number;
  referencesDisabled: boolean;
  optimizationDisabled: boolean;
  onOptimizationChange: (id: string, running: boolean) => void;
  onSelect: () => void;
  onRemove: () => void;
  onPrompt: (prompt: string) => void;
  onReferencesChange: (references: ReferenceImage[], prompt: string) => void;
  onReadingChange: (reading: boolean) => void;
}) {
  const t = useMessages(imageWorkspaceMessages);
  const optimizer = usePromptOptimizer({
    value: region.prompt,
    onChange: onPrompt,
    maxLength: localEditPromptLimit,
    tool: "local-edit",
    disabled: locked || optimizationDisabled,
  });
  const { running } = optimizer;
  const references = region.references ?? [];
  useLayoutEffect(() => {
    if (!running) return;
    onOptimizationChange(region.id, true);
    return () => onOptimizationChange(region.id, false);
  }, [region.id, running, onOptimizationChange]);
  return (
    <section
      className="repair-region-card"
      id={`repair-region-${region.id}`}
      data-selected={selected}
      aria-label={t.region(number)}
    >
      <div className="repair-region-heading">
        <Button
          variant="ghost"
          size="sm"
          className="repair-region-select"
          aria-label={t.region(number)}
          onPress={onSelect}
        >
          <span className="repair-badge">{number}</span>
          {t.region(number)}
          <span className="required-indicator" aria-hidden="true">
            *
          </span>
        </Button>
        <Button
          size="sm"
          variant="ghost"
          isIconOnly
          className="repair-region-remove"
          aria-label={t.deleteRegion(number)}
          isDisabled={locked || running}
          onPress={onRemove}
        >
          <UiIcon icon={IconTrash} />
        </Button>
      </div>
      <ReferencePromptField
        className="repair-prompt-field"
        ariaLabel={t.regionNote(number)}
        isRequired
        value={optimizer.preview ?? region.prompt}
        readOnly={locked || running}
        busy={running}
        onFocus={onSelect}
        onChange={onPrompt}
        references={references}
        maxReferences={referencesDisabled ? references.length : referenceLimit}
        unavailableReferenceIds={[sourceId]}
        onReferencesInsert={(images, prompt) =>
          onReferencesChange([...references, ...images], prompt)
        }
        rows={4}
        maxLength={localEditPromptLimit}
        placeholder={t.regionPlaceholder}
      />
      {(optimizer.canStart || running || optimizer.canUndo) && (
        <div className="repair-prompt-actions">
          <PromptOptimizeActions optimizer={optimizer} prompt={region.prompt} />
        </div>
      )}
      {showReferences && (
        <div className="repair-references">
          <ReferencePicker
            label={t.editReferences}
            addLabel={t.uploadReference}
            references={references}
            limit={referenceLimit}
            showCount={false}
            disabled={referencesDisabled}
            prompt={region.prompt}
            onChange={onReferencesChange}
            onReadingChange={onReadingChange}
          />
        </div>
      )}
    </section>
  );
}
