import { Button, TextArea, TextField } from "@heroui/react";
import { IconTrash } from "@tabler/icons-react";
import { UiIcon } from "../../../components/ui-icon";
import { useMessages } from "../../../i18n/messages";
import { ReferencePicker } from "../../generation/references/reference-picker";
import type { ReferenceImage } from "../../generation/studio-state";
import { imageWorkspaceMessages } from "../image-workspace-messages";
import type { RepairRegion } from "./local-repair-state";

/** 区域卡片在提示词下方显示该区域的上传入口、缩略图和预览。 */
export function RepairRegionCard({
  region,
  number,
  selected,
  locked,
  showReferences,
  referenceLimit,
  referencesDisabled,
  onSelect,
  onRemove,
  onPrompt,
  onReferencesChange,
  onReadingChange,
}: {
  region: RepairRegion;
  number: number;
  selected: boolean;
  locked: boolean;
  showReferences: boolean;
  referenceLimit: number;
  referencesDisabled: boolean;
  onSelect: () => void;
  onRemove: () => void;
  onPrompt: (prompt: string) => void;
  onReferencesChange: (references: ReferenceImage[], prompt: string) => void;
  onReadingChange: (reading: boolean) => void;
}) {
  const t = useMessages(imageWorkspaceMessages);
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
          isDisabled={locked}
          onPress={onRemove}
        >
          <UiIcon icon={IconTrash} />
        </Button>
      </div>
      <TextField
        aria-label={t.regionNote(number)}
        isRequired
        value={region.prompt}
        isDisabled={locked}
        onFocus={onSelect}
        onChange={onPrompt}
      >
        <TextArea rows={4} maxLength={900} placeholder={t.regionPlaceholder} />
      </TextField>
      {showReferences && (
        <div className="repair-references">
          <ReferencePicker
            label={t.editReferences}
            addLabel={t.uploadReference}
            references={region.references ?? []}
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
