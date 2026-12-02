import {
  Button,
  Disclosure,
  Form,
  Input,
  Label,
  ListBox,
  Select,
  Table,
  TextField,
  Tooltip,
} from "@heroui/react";
import {
  IconChevronUp,
  IconEdit,
  IconGripVertical,
  IconPlugConnected,
  IconSearch,
  IconTrash,
} from "@tabler/icons-react";
import type { RefObject } from "react";
import { UiIcon } from "../../components/ui-icon";
import type { ConfigEdit } from "./config-editor";
import type { ConfigRow } from "./model-table-data";
import { categories } from "./options";
import type { ModelSection } from "./pages";
import type { useCatalogReorder } from "./use-catalog-reorder";

/** 模型渠道与默认路由顶部的筛选表单。 */
export function ModelFilterBar({
  label,
  categorized,
  queryText,
  category,
  filterToggle,
  onQueryChange,
  onCategoryChange,
  onSubmit,
  onReset,
  onCollapse,
}: {
  label: string;
  categorized: boolean;
  queryText: string;
  category: string;
  filterToggle: RefObject<HTMLButtonElement | null>;
  onQueryChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onSubmit: () => void;
  onReset: () => void;
  onCollapse: () => void;
}) {
  return (
    <Disclosure.Content>
      <Disclosure.Body className="system-filter-body">
        <Form
          className="system-filter model-filter"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          <TextField value={queryText} onChange={onQueryChange}>
            <Label>名称 / 关键字</Label>
            <Input placeholder={`搜索${label}`} />
          </TextField>
          {categorized && (
            <Select
              aria-label="模型分类"
              value={category}
              onChange={(v) => {
                if (typeof v === "string") onCategoryChange(v);
              }}
            >
              <Label>分类</Label>
              <Select.Trigger>
                <Select.Value />
                <Select.Indicator />
              </Select.Trigger>
              <Select.Popover>
                <ListBox>
                  {[{ id: "all", name: "全部分类" }, ...categories].map((c) => (
                    <ListBox.Item key={c.id} id={c.id} textValue={c.name}>
                      {c.name}
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                  ))}
                </ListBox>
              </Select.Popover>
            </Select>
          )}
          <div className="system-filter-actions">
            <Button variant="secondary" onPress={onReset}>
              重置
            </Button>
            <Button variant="primary" type="submit">
              <UiIcon icon={IconSearch} size={14} />
              搜索
            </Button>
            <Button
              variant="ghost"
              className="system-filter-collapse"
              onPress={() => {
                onCollapse();
                filterToggle.current?.focus();
              }}
            >
              收起
              <UiIcon icon={IconChevronUp} size={14} />
            </Button>
          </div>
        </Form>
      </Disclosure.Body>
    </Disclosure.Content>
  );
}

/** 渲染模型配置表格及目录排序、测试、编辑、删除操作。 */
export function ModelServicesTable({
  section,
  label,
  columns,
  rows,
  canReorder,
  canTest,
  canSave,
  canDelete,
  testPending,
  reorder,
  onTest,
  onEdit,
  onRemove,
}: {
  section: ModelSection;
  label: string;
  columns: string[];
  rows: ConfigRow[];
  canReorder: boolean;
  canTest: boolean;
  canSave: boolean;
  canDelete: boolean;
  testPending: boolean;
  reorder: ReturnType<typeof useCatalogReorder>;
  onTest: (id: string) => void;
  onEdit: (edit: ConfigEdit) => void;
  onRemove: (row: ConfigRow) => void;
}) {
  return (
    <Table
      ref={reorder.tableRef}
      className={`access-table-wrap ${section === "catalog" ? "model-catalog-sort-table" : ""}`}
      data-sorting-active={reorder.draggingId !== null}
      data-sort-pointer={reorder.pointerInput}
      onPointerDownCapture={reorder.onPointerDown}
      onDragStartCapture={reorder.onDragStartCapture}
      onDragOverCapture={reorder.onDragOver}
      onKeyDownCapture={(event) => {
        reorder.setPointerInput(false);
        if (!canReorder || !event.altKey || (event.key !== "ArrowUp" && event.key !== "ArrowDown"))
          return;
        const id =
          event.target instanceof HTMLElement
            ? event.target.closest("tr[data-model-id]")?.getAttribute("data-model-id")
            : null;
        if (!id) return;
        event.preventDefault();
        event.stopPropagation();
        reorder.moveBy(id, event.key === "ArrowUp" ? -1 : 1);
      }}
    >
      <Table.ScrollContainer>
        <Table.Content
          className="access-table"
          aria-label={`${label}列表`}
          {...(canReorder ? { dragAndDropHooks: reorder.dragAndDropHooks } : {})}
        >
          <Table.Header>
            {canReorder && <Table.Column className="model-drag-column">排序</Table.Column>}
            {columns.map((column, i) => (
              <Table.Column key={column} isRowHeader={i === 0}>
                {column}
              </Table.Column>
            ))}
            <Table.Column className="access-actions-head">操作</Table.Column>
          </Table.Header>
          <Table.Body renderEmptyState={() => <p className="access-empty">没有匹配的记录</p>}>
            {rows.map((row) => (
              <Table.Row
                key={row.id}
                id={row.id}
                textValue={row.name}
                data-model-id={row.id}
                data-sorting={reorder.draggingId === row.id || undefined}
              >
                {canReorder && (
                  <Table.Cell>
                    <span
                      className="model-drag-handle-area"
                      title="拖动排序，或聚焦行后按 Alt+↑/↓ 调整顺序"
                    >
                      <Button
                        slot="drag"
                        isIconOnly
                        variant="ghost"
                        size="sm"
                        className="table-action model-drag-handle"
                        aria-label={`拖动排序 ${row.name}`}
                        isDisabled={reorder.isPending}
                      >
                        <UiIcon icon={IconGripVertical} size={14} />
                      </Button>
                    </span>
                  </Table.Cell>
                )}
                {row.cells.map((cell, i) => (
                  <Table.Cell key={columns[i]}>{cell}</Table.Cell>
                ))}
                <Table.Cell>
                  <div className="access-actions">
                    {row.testId && canTest && (
                      <Tooltip delay={180} closeDelay={0}>
                        <Button
                          isIconOnly
                          variant="ghost"
                          size="sm"
                          className="table-action"
                          aria-label="检查连接"
                          isDisabled={testPending}
                          onPress={() => onTest(row.testId ?? "")}
                        >
                          <UiIcon icon={IconPlugConnected} size={14} />
                        </Button>
                        <Tooltip.Content>检查连接</Tooltip.Content>
                      </Tooltip>
                    )}
                    {canSave && (
                      <Tooltip delay={180} closeDelay={0}>
                        <Button
                          isIconOnly
                          variant="ghost"
                          size="sm"
                          className="table-action"
                          aria-label={`编辑${label}`}
                          onPress={() => onEdit(row.edit)}
                        >
                          <UiIcon icon={IconEdit} size={14} />
                        </Button>
                        <Tooltip.Content>编辑{label}</Tooltip.Content>
                      </Tooltip>
                    )}
                    {canDelete && (
                      <Tooltip delay={180} closeDelay={0}>
                        <Button
                          isIconOnly
                          variant="ghost"
                          size="sm"
                          className="table-action access-danger"
                          aria-label={`删除${label}`}
                          onPress={() => onRemove(row)}
                        >
                          <UiIcon icon={IconTrash} size={14} />
                        </Button>
                        <Tooltip.Content>删除{label}</Tooltip.Content>
                      </Tooltip>
                    )}
                  </div>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}
