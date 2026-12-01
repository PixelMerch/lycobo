import { Button, Chip, Table, Tooltip } from "@heroui/react";
import {
  IconChevronDown,
  IconChevronRight,
  IconEdit,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { menuIcon } from "../../components/menu-icons";
import { UiIcon } from "../../components/ui-icon";
import type { MenuEntry, MenuList } from "./menu-client";
import { MENU_TYPE_LABELS } from "./menu-drawer";

export type MenuTreeRow = { row: MenuEntry; depth: number };

function MenuDeleteAction({
  row,
  onDelete,
}: {
  row: MenuEntry;
  onDelete: (row: MenuEntry) => void;
}) {
  const button = (
    <Button
      isIconOnly
      variant="ghost"
      size="sm"
      className="table-action access-danger"
      aria-label={`删除菜单${row.title}`}
      isDisabled={!!row.protected}
      onPress={() => {
        if (!row.protected) onDelete(row);
      }}
    >
      <UiIcon icon={IconTrash} size={14} />
    </Button>
  );
  return (
    <Tooltip delay={180} closeDelay={0}>
      {row.protected ? (
        <Tooltip.Trigger
          role="group"
          tabIndex={0}
          aria-label="受保护菜单不可删除"
          className="disabled-table-action"
        >
          {button}
        </Tooltip.Trigger>
      ) : (
        button
      )}
      <Tooltip.Content>{row.protected ? "受保护菜单不可删除" : "删除菜单"}</Tooltip.Content>
    </Tooltip>
  );
}

function MenuRowActions({
  row,
  canCreate,
  canEdit,
  canDelete,
  onAddChild,
  onEdit,
  onDelete,
}: {
  row: MenuEntry;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onAddChild: (parentId: string) => void;
  onEdit: (row: MenuEntry) => void;
  onDelete: (row: MenuEntry) => void;
}) {
  return (
    <div className="access-actions">
      {canCreate && row.type !== "button" && (
        <Tooltip delay={180} closeDelay={0}>
          <Button
            isIconOnly
            variant="ghost"
            size="sm"
            className="table-action"
            aria-label={`新增${row.title}下级`}
            onPress={() => onAddChild(row.id)}
          >
            <UiIcon icon={IconPlus} size={14} />
          </Button>
          <Tooltip.Content>新增下级</Tooltip.Content>
        </Tooltip>
      )}
      {canEdit && (
        <Tooltip delay={180} closeDelay={0}>
          <Button
            isIconOnly
            variant="ghost"
            size="sm"
            className="table-action"
            aria-label={`编辑菜单${row.title}`}
            onPress={() => onEdit(row)}
          >
            <UiIcon icon={IconEdit} size={14} />
          </Button>
          <Tooltip.Content>编辑菜单</Tooltip.Content>
        </Tooltip>
      )}
      {canDelete && <MenuDeleteAction row={row} onDelete={onDelete} />}
    </div>
  );
}

/** 渲染层级菜单管理表格。 */
export function MenuTable({
  rows,
  entries,
  targets,
  collapsed,
  canCreate,
  canEdit,
  canDelete,
  onToggleCollapse,
  onAddChild,
  onEdit,
  onDelete,
}: {
  rows: MenuTreeRow[];
  entries: MenuEntry[];
  targets: MenuList["targets"];
  collapsed: Set<string>;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onToggleCollapse: (id: string) => void;
  onAddChild: (parentId: string) => void;
  onEdit: (row: MenuEntry) => void;
  onDelete: (row: MenuEntry) => void;
}) {
  return (
    <Table className="access-table-wrap">
      <Table.ScrollContainer>
        <Table.Content className="access-table menu-table" aria-label="菜单管理列表">
          <Table.Header>
            <Table.Column isRowHeader>标题</Table.Column>
            <Table.Column>类型</Table.Column>
            <Table.Column>权限标识</Table.Column>
            <Table.Column>路由地址</Table.Column>
            <Table.Column>页面组件</Table.Column>
            <Table.Column>排序</Table.Column>
            <Table.Column>显示</Table.Column>
            <Table.Column className="access-actions-head">操作</Table.Column>
          </Table.Header>
          <Table.Body renderEmptyState={() => <p className="access-empty">没有匹配的记录</p>}>
            {rows.map(({ row, depth }) => {
              const hasChildren = entries.some((e) => e.parent_id === row.id);
              const target = targets.find((t) => t.id === row.page_id);
              const isCollapsed = collapsed.has(row.id);
              return (
                <Table.Row key={row.id} id={row.id} textValue={row.title}>
                  <Table.Cell>
                    <div className={`menu-title menu-depth-${depth}`}>
                      <Button
                        size="sm"
                        variant="ghost"
                        isIconOnly
                        aria-label={`${isCollapsed ? "展开" : "收起"}${row.title}`}
                        isDisabled={!hasChildren}
                        onPress={() => onToggleCollapse(row.id)}
                      >
                        <UiIcon icon={isCollapsed ? IconChevronRight : IconChevronDown} size={14} />
                      </Button>
                      <UiIcon icon={menuIcon(row.icon)} size={18} />
                      <span>{row.title}</span>
                    </div>
                  </Table.Cell>
                  <Table.Cell>
                    <Chip
                      size="sm"
                      variant="soft"
                      color={row.type === "directory" ? "accent" : "default"}
                    >
                      {MENU_TYPE_LABELS[row.type]}
                    </Chip>
                  </Table.Cell>
                  <Table.Cell>
                    <code>{row.permission || "—"}</code>
                  </Table.Cell>
                  <Table.Cell>{target?.path || "—"}</Table.Cell>
                  <Table.Cell>
                    <span className="access-muted">{target?.component || "—"}</span>
                  </Table.Cell>
                  <Table.Cell>{row.sort_order}</Table.Cell>
                  <Table.Cell>
                    <span className={`system-status ${row.visible ? "is-enabled" : ""}`}>
                      {row.visible ? "显示" : "隐藏"}
                    </span>
                  </Table.Cell>
                  <Table.Cell>
                    <MenuRowActions
                      row={row}
                      canCreate={canCreate}
                      canEdit={canEdit}
                      canDelete={canDelete}
                      onAddChild={onAddChild}
                      onEdit={onEdit}
                      onDelete={onDelete}
                    />
                  </Table.Cell>
                </Table.Row>
              );
            })}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
      {rows.length === 0 && <p className="access-empty">没有匹配的菜单</p>}
    </Table>
  );
}
