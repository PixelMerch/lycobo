import {
  Button,
  Checkbox,
  Chip,
  type Selection,
  type SortDescriptor,
  Table,
  Tooltip,
} from "@heroui/react";
import { IconEdit, IconTrash } from "@tabler/icons-react";
import { UiIcon } from "../../components/ui-icon";
import { type DemoTask, formatNumber, statusColors, statusLabels } from "./demo-data";

function TaskRecordActions({
  record,
  onEdit,
  onDelete,
}: {
  record: DemoTask;
  onEdit: (task: DemoTask) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <div className="row-actions">
      <Tooltip delay={180} closeDelay={0}>
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          className="table-action"
          aria-label={`编辑${record.title}`}
          onPress={() => onEdit(record)}
        >
          <UiIcon icon={IconEdit} size={14} />
        </Button>
        <Tooltip.Content>编辑任务</Tooltip.Content>
      </Tooltip>
      <Tooltip delay={180} closeDelay={0}>
        <Button
          isIconOnly
          size="sm"
          variant="ghost"
          className="table-action access-danger"
          aria-label={`删除${record.title}`}
          onPress={() => onDelete(record.id)}
        >
          <UiIcon icon={IconTrash} size={14} />
        </Button>
        <Tooltip.Content>删除任务</Tooltip.Content>
      </Tooltip>
    </div>
  );
}

/** 展示演示任务数据表格及行级操作。 */
export function TaskRecordsTable({
  visible,
  selected,
  sort,
  onSelectionChange,
  onSortChange,
  onClearFilters,
  onEdit,
  onDelete,
}: {
  visible: DemoTask[];
  selected: Set<string>;
  sort: SortDescriptor;
  onSelectionChange: (keys: Selection) => void;
  onSortChange: (next: SortDescriptor) => void;
  onClearFilters: () => void;
  onEdit: (task: DemoTask) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <Table className="demo-table">
      <Table.ScrollContainer>
        <Table.Content
          aria-label="创作任务列表"
          selectionMode="multiple"
          selectionBehavior="toggle"
          selectedKeys={selected}
          onSelectionChange={onSelectionChange}
          sortDescriptor={sort}
          onSortChange={onSortChange}
        >
          <Table.Header>
            <Table.Column>
              <Checkbox slot="selection" aria-label="选择本页全部任务">
                <Checkbox.Content>
                  <Checkbox.Control>
                    <Checkbox.Indicator />
                  </Checkbox.Control>
                </Checkbox.Content>
              </Checkbox>
            </Table.Column>
            <Table.Column id="title" isRowHeader allowsSorting>
              任务名称
            </Table.Column>
            <Table.Column>所属组织</Table.Column>
            <Table.Column>任务类型</Table.Column>
            <Table.Column>状态</Table.Column>
            <Table.Column id="credits" allowsSorting>
              积分
            </Table.Column>
            <Table.Column id="createdAt" allowsSorting>
              创建时间
            </Table.Column>
            <Table.Column>操作</Table.Column>
          </Table.Header>
          <Table.Body
            items={visible}
            renderEmptyState={() => (
              <div className="records-empty">
                <h3>没有找到匹配记录</h3>
                <p>试试其他关键词，或清除筛选条件。</p>
                <Button size="sm" variant="secondary" onPress={onClearFilters}>
                  清除筛选
                </Button>
              </div>
            )}
          >
            {(r) => (
              <Table.Row id={r.id} textValue={r.title}>
                <Table.Cell>
                  <Checkbox slot="selection" aria-label={`选择${r.title}`}>
                    <Checkbox.Content>
                      <Checkbox.Control>
                        <Checkbox.Indicator />
                      </Checkbox.Control>
                    </Checkbox.Content>
                  </Checkbox>
                </Table.Cell>
                <Table.Cell>
                  <div className="task-name">
                    <strong>{r.title}</strong>
                    <span>{r.id}</span>
                  </div>
                </Table.Cell>
                <Table.Cell>{r.organization}</Table.Cell>
                <Table.Cell>{r.kind}</Table.Cell>
                <Table.Cell>
                  <Chip size="sm" color={statusColors[r.status]} variant="soft">
                    {statusLabels[r.status]}
                  </Chip>
                </Table.Cell>
                <Table.Cell>{formatNumber(r.credits)}</Table.Cell>
                <Table.Cell>{r.createdAt}</Table.Cell>
                <Table.Cell>
                  <TaskRecordActions record={r} onEdit={onEdit} onDelete={onDelete} />
                </Table.Cell>
              </Table.Row>
            )}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}
