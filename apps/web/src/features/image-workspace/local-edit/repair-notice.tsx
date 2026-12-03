import { Toast } from "@heroui/react";
import type { ImageJob } from "@lycoboai/contracts";
import { useEffect, useState } from "react";
import { currentMessages } from "../../../i18n/messages";
import { toastTimeout } from "../../../lib/toast";
import { imageWorkspaceMessages } from "../image-workspace-messages";

const failedStatuses = ["failed", "partially_failed", "needs_reconciliation"];

function repairOutcome(job: ImageJob | undefined) {
  if (!job) return null;
  if (failedStatuses.includes(job.status)) return "failed";
  return job.status === "succeeded" ? "succeeded" : null;
}

/** 当前预览中新提交的任务完成后提示一次，切换图片时结束该预览的通知。 */
export function RepairNoticeRegion({ job }: { job: ImageJob | undefined }) {
  const [queue] = useState(() => new Toast.Queue({ maxVisibleToasts: 1 }));
  const jobId = job?.id;
  const outcome = repairOutcome(job);
  useEffect(() => {
    if (!jobId || !outcome) return;
    const t = currentMessages(imageWorkspaceMessages);
    const id = queue.add(
      { title: outcome === "succeeded" ? t.editDone : t.editFailed },
      { timeout: toastTimeout },
    );
    return () => queue.close(id);
  }, [jobId, outcome, queue]);
  return <Toast.Provider placement="bottom end" queue={queue} maxVisibleToasts={1} />;
}
