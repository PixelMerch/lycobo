import { Button } from "@heroui/react";
import { IconArrowLeft, IconPlus } from "@tabler/icons-react";
import { useCallback, useState } from "react";
import { DialogClose } from "../../../components/overlays/dialog-close";
import { UiIcon } from "../../../components/ui-icon";
import { GenerateButton } from "../../generation/composer/generate-button";
import { userHistoryPrompt } from "../../generation/prompt-display";
import type { PreviewImage } from "../image-preview";
import { RepairRegionCard } from "./repair-region-card";
import type { LocalRepairEditor } from "./use-local-repair";
import "./local-repair.css";
import { useMessages } from "../../../i18n/messages";
import { imageWorkspaceMessages } from "../image-workspace-messages";

/** 局部编辑面板将各区域提示词和对应的参考图提交为一张修改版。 */
export function LocalRepairPanel({
  source,
  editor,
  onBack,
  onPreview,
}: {
  source: PreviewImage;
  editor: LocalRepairEditor;
  onBack: () => void;
  onPreview: (image: PreviewImage) => void;
}) {
  const t = useMessages(imageWorkspaceMessages);
  const [optimizingRegion, setOptimizingRegion] = useState<string | null>(null);
  const onOptimizationChange = useCallback((id: string, running: boolean) => {
    if (running) setOptimizingRegion(id);
    else setOptimizingRegion((current) => (current === id ? null : current));
  }, []);
  const {
    draft,
    image,
    models,
    available,
    busy,
    locked,
    pending,
    ownPending,
    canGenerate,
    referenceLimit,
    referenceCount,
    changeReferences,
    readingRegion,
    setReadingRegion,
    generate,
    selected,
    setSelected,
    change,
    add,
    submit,
  } = editor;
  const submitLabel = ownPending ? t.confirmLastSubmission : t.generateNow;
  return (
    <aside
      className="image-preview-info repair-info image-preview-workspace-panel"
      aria-label={t.editSettings}
    >
      <div className="image-preview-close-row">
        <DialogClose fullScreen label={t.closePreview} className="image-preview-close" />
      </div>
      <header>
        <Button variant="ghost" size="sm" className="repair-back" onPress={onBack}>
          <UiIcon icon={IconArrowLeft} />
          {t.backToDetails}
        </Button>
        <h2>{t.editImage}</h2>
        <p className="repair-lead">{t.editLead}</p>
        {referenceLimit > 0 && (
          <p className="repair-lead">{t.referenceUsage(referenceCount, referenceLimit)}</p>
        )}
      </header>
      <div className="repair-regions">
        {draft.regions.map((region, index) => (
          <RepairRegionCard
            key={region.id}
            region={region}
            sourceId={source.id}
            number={index + 1}
            selected={selected === region.id}
            locked={locked}
            showReferences={referenceLimit > 0 || !!region.references?.length}
            referenceLimit={
              (region.references?.length ?? 0) + Math.max(0, referenceLimit - referenceCount)
            }
            referencesDisabled={
              locked ||
              optimizingRegion !== null ||
              (readingRegion !== null && readingRegion !== region.id)
            }
            optimizationDisabled={
              readingRegion !== null ||
              (optimizingRegion !== null && optimizingRegion !== region.id)
            }
            onOptimizationChange={onOptimizationChange}
            onReferencesChange={(references, prompt) =>
              changeReferences(region.id, references, prompt)
            }
            onReadingChange={(reading) => {
              if (reading) setReadingRegion(region.id);
              else setReadingRegion((current) => (current === region.id ? null : current));
            }}
            onSelect={() => setSelected(region.id)}
            onRemove={() => change(draft.regions.filter((value) => value.id !== region.id))}
            onPrompt={(prompt) =>
              change(
                draft.regions.map((value) =>
                  value.id === region.id ? { ...value, prompt } : value,
                ),
              )
            }
          />
        ))}
        <Button
          fullWidth
          variant="tertiary"
          size="sm"
          className="repair-add"
          isDisabled={locked || !image || draft.regions.length >= 8}
          onPress={add}
        >
          <UiIcon icon={IconPlus} />
          {t.addRegion}
        </Button>
      </div>
      <div className="repair-submit">
        {!available && models.isSuccess && <p className="repair-message">{t.unsupported}</p>}
        {referenceCount > referenceLimit && !ownPending && models.isSuccess && (
          <p className="repair-message" role="status">
            {t.referenceLimitChanged(referenceLimit)}
          </p>
        )}
        {pending && !ownPending && <p className="repair-message">{t.confirmElsewhere}</p>}
        <GenerateButton
          label={busy ? t.generating : submitLabel}
          submitting={generate.isPending}
          processing={busy}
          submittingLabel={t.generating}
          isDisabled={
            !available ||
            !image ||
            busy ||
            !canGenerate ||
            optimizingRegion !== null ||
            (pending && !ownPending)
          }
          cost={ownPending || busy ? undefined : models.data?.unitCredits}
          onPress={submit}
        />
        <RepairResultButton editor={editor} sourceId={source.id} onPreview={onPreview} />
      </div>
    </aside>
  );
}

function RepairResultButton({
  editor,
  sourceId,
  onPreview,
}: {
  editor: LocalRepairEditor;
  sourceId: string;
  onPreview: (image: PreviewImage) => void;
}) {
  const t = useMessages(imageWorkspaceMessages);
  const { job, result } = editor;
  const id = result?.output_asset_id;
  const task = job.data;
  if (!id || !task) return null;
  return (
    <Button
      variant="secondary"
      fullWidth
      className="repair-result"
      onPress={() =>
        onPreview({
          id,
          publicId: result.output_public_id,
          width: result.width,
          height: result.height,
          meta: {
            taskId: task.id,
            taskPublicId: task.public_id,
            model: task.model,
            prompt: userHistoryPrompt(task),
            createdAt: task.created_at,
            references: task.input?.referenceAssetIds ?? [sourceId],
          },
        })
      }
    >
      {t.viewEdited}
    </Button>
  );
}
