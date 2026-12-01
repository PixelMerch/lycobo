import { Button, Disclosure, Modal, Tooltip } from "@heroui/react";
import { IconPlus, IconRefresh, IconSearch } from "@tabler/icons-react";
import type { ReactNode, RefObject } from "react";
import { ManagementListHeader } from "../../components/management-list-header";
import { UiIcon } from "../../components/ui-icon";
import type { ConfigRow } from "./model-table-data";
import type { ModelSection } from "./pages";

/** 渲染模型管理页面列表顶部操作栏。 */
export function ModelSectionHeader({
  section,
  label,
  description,
  canCreate,
  createDisabled,
  showFilters,
  expanded,
  fetching,
  filterToggle,
  controls,
  onCreate,
  onRefresh,
}: {
  section: ModelSection;
  label: string;
  description: string;
  canCreate: boolean;
  createDisabled: boolean;
  showFilters: boolean;
  expanded: boolean;
  fetching: boolean;
  filterToggle: RefObject<HTMLButtonElement | null>;
  controls?: ReactNode;
  onCreate: () => void;
  onRefresh: () => void;
}) {
  return (
    <ManagementListHeader
      controls={controls}
      title={`${label}列表`}
      description={description}
      actions={
        <>
          {canCreate && (
            <Button variant="primary" isDisabled={createDisabled} onPress={onCreate}>
              <UiIcon icon={IconPlus} size={14} />
              {section === "routes" ? "配置默认渠道" : `新增${label}`}
            </Button>
          )}
          {showFilters && (
            <Disclosure.Heading className="system-filter-heading">
              <Button
                ref={filterToggle}
                slot="trigger"
                isIconOnly
                variant={expanded ? "secondary" : "ghost"}
                aria-label={expanded ? "隐藏筛选条件" : "显示筛选条件"}
              >
                <UiIcon icon={IconSearch} size={18} />
              </Button>
            </Disclosure.Heading>
          )}
          <Tooltip delay={180} closeDelay={0}>
            <Button
              isIconOnly
              variant="ghost"
              aria-label={`刷新${label}`}
              isDisabled={fetching}
              onPress={onRefresh}
            >
              <UiIcon icon={IconRefresh} size={18} />
            </Button>
            <Tooltip.Content>{`刷新${label}`}</Tooltip.Content>
          </Tooltip>
        </>
      }
    />
  );
}

/** 渲染模型配置项删除二次确认弹窗。 */
export function ModelDeleteModal({
  label,
  removing,
  pending,
  onClose,
  onConfirm,
}: {
  label: string;
  removing: ConfigRow | null;
  pending: boolean;
  onClose: () => void;
  onConfirm: (row: ConfigRow) => void;
}) {
  return (
    <Modal.Backdrop
      isOpen={!!removing}
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <Modal.Container>
        <Modal.Dialog>
          <Modal.Header>
            <Modal.Heading>删除{label}</Modal.Heading>
          </Modal.Header>
          <Modal.Body>确认删除“{removing?.name}”？被其他配置引用时需要先解除关联。</Modal.Body>
          <Modal.Footer>
            <Button variant="tertiary" isDisabled={pending} onPress={onClose}>
              取消
            </Button>
            <Button
              variant="danger"
              isPending={pending}
              onPress={() => {
                if (removing) onConfirm(removing);
              }}
            >
              删除
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
