import { Button, Table, Tooltip } from "@heroui/react";
import { IconBan, IconEdit, IconPlayerPlay, IconTrash, IconUserOff } from "@tabler/icons-react";
import type { RefObject } from "react";
import { UiIcon } from "../../components/ui-icon";
import { type AccessEdit, formatAccessDate, type Role, type User } from "./access-types";

function UserRowActions({
  user,
  canStatus,
  canEdit,
  canDelete,
  statusPending,
  onToggleStatus,
  onEdit,
  onDelete,
}: {
  user: User;
  canStatus: boolean;
  canEdit: boolean;
  canDelete: boolean;
  statusPending: boolean;
  onToggleStatus: (user: User) => void;
  onEdit: (edit: AccessEdit) => void;
  onDelete: (edit: AccessEdit) => void;
}) {
  const statusLabel = user.disabled_at ? "启用用户" : "禁用用户";
  return (
    <div className="access-actions">
      {canStatus && !user.is_super_admin && (
        <Tooltip delay={180} closeDelay={0}>
          <Button
            isIconOnly
            aria-label={statusLabel}
            size="sm"
            className="table-action"
            variant="ghost"
            isDisabled={statusPending}
            onPress={() => onToggleStatus(user)}
          >
            <UiIcon icon={user.disabled_at ? IconPlayerPlay : IconBan} size={14} />
          </Button>
          <Tooltip.Content>{statusLabel}</Tooltip.Content>
        </Tooltip>
      )}
      {canEdit && (
        <Tooltip delay={180} closeDelay={0}>
          <Button
            isIconOnly
            aria-label="编辑用户"
            size="sm"
            className="table-action"
            variant="ghost"
            onPress={() => onEdit({ id: user.id, user })}
          >
            <UiIcon icon={IconEdit} size={14} />
          </Button>
          <Tooltip.Content>编辑用户</Tooltip.Content>
        </Tooltip>
      )}
      {canDelete && !user.is_super_admin && (
        <Tooltip delay={180} closeDelay={0}>
          <Button
            isIconOnly
            aria-label="停用用户"
            size="sm"
            variant="ghost"
            className="table-action access-danger"
            onPress={() => onDelete({ id: user.id, user })}
          >
            <UiIcon icon={IconUserOff} size={14} />
          </Button>
          <Tooltip.Content>停用用户</Tooltip.Content>
        </Tooltip>
      )}
    </div>
  );
}

function userRoleNames(user: User, roles: Role[]) {
  return (
    roles
      .filter((role) => user.role_ids.includes(role.id))
      .map((role) => role.name)
      .join("、") || "未分配角色"
  );
}

/** 渲染管理员账号列表表格。 */
export function AccessUsersTable({
  users,
  roles,
  viewportRef,
  canStatus,
  canEdit,
  canDelete,
  statusPending,
  onToggleStatus,
  onEdit,
  onDelete,
}: {
  users: User[];
  roles: Role[];
  viewportRef: RefObject<HTMLDivElement | null>;
  canStatus: boolean;
  canEdit: boolean;
  canDelete: boolean;
  statusPending: boolean;
  onToggleStatus: (user: User) => void;
  onEdit: (edit: AccessEdit) => void;
  onDelete: (edit: AccessEdit) => void;
}) {
  return (
    <Table className="access-table-wrap">
      <Table.ScrollContainer ref={viewportRef}>
        <Table.Content className="access-table" aria-label="管理员列表">
          <Table.Header>
            <Table.Column isRowHeader>账号</Table.Column>
            <Table.Column>用户ID</Table.Column>
            <Table.Column>角色</Table.Column>
            <Table.Column>状态</Table.Column>
            <Table.Column>创建时间</Table.Column>
            <Table.Column className="access-actions-head">操作</Table.Column>
          </Table.Header>
          <Table.Body renderEmptyState={() => <p className="access-empty">没有匹配的记录</p>}>
            {users.map((user) => (
              <Table.Row key={user.id} id={user.id} textValue={user.account}>
                <Table.Cell>
                  <span className="access-name">{user.account}</span>
                </Table.Cell>
                <Table.Cell>
                  <code className="system-id" title={user.id}>
                    {user.id.slice(0, 8)}
                  </code>
                </Table.Cell>
                <Table.Cell>
                  {user.is_super_admin ? (
                    "超级管理员"
                  ) : (
                    <span className="access-muted">{userRoleNames(user, roles)}</span>
                  )}
                </Table.Cell>
                <Table.Cell>
                  <span className={`system-status ${!user.disabled_at ? "is-enabled" : ""}`}>
                    {user.disabled_at ? "已禁用" : "已启用"}
                  </span>
                </Table.Cell>
                <Table.Cell>{formatAccessDate(user.created_at)}</Table.Cell>
                <Table.Cell>
                  <UserRowActions
                    user={user}
                    canStatus={canStatus}
                    canEdit={canEdit}
                    canDelete={canDelete}
                    statusPending={statusPending}
                    onToggleStatus={onToggleStatus}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}

function RoleRowActions({
  role,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
}: {
  role: Role;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: (edit: AccessEdit) => void;
  onDelete: (edit: AccessEdit) => void;
}) {
  return (
    <div className="access-actions">
      {canEdit && (
        <Tooltip delay={180} closeDelay={0}>
          <Button
            isIconOnly
            aria-label="配置权限"
            size="sm"
            className="table-action"
            variant="ghost"
            onPress={() => onEdit({ id: role.id, role })}
          >
            <UiIcon icon={IconEdit} size={14} />
          </Button>
          <Tooltip.Content>配置权限</Tooltip.Content>
        </Tooltip>
      )}
      {canDelete && (
        <Tooltip delay={180} closeDelay={0}>
          <Button
            isIconOnly
            aria-label="删除角色"
            size="sm"
            variant="ghost"
            className="table-action access-danger"
            onPress={() => onDelete({ id: role.id, role })}
          >
            <UiIcon icon={IconTrash} size={14} />
          </Button>
          <Tooltip.Content>删除角色</Tooltip.Content>
        </Tooltip>
      )}
    </div>
  );
}

/** 渲染角色与授权列表表格。 */
export function AccessRolesTable({
  roles,
  viewportRef,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
}: {
  roles: Role[];
  viewportRef: RefObject<HTMLDivElement | null>;
  canEdit: boolean;
  canDelete: boolean;
  onEdit: (edit: AccessEdit) => void;
  onDelete: (edit: AccessEdit) => void;
}) {
  return (
    <Table className="access-table-wrap">
      <Table.ScrollContainer ref={viewportRef}>
        <Table.Content className="access-table" aria-label="角色列表">
          <Table.Header>
            <Table.Column isRowHeader>角色名称</Table.Column>
            <Table.Column>说明</Table.Column>
            <Table.Column>授权项</Table.Column>
            <Table.Column>关联用户</Table.Column>
            <Table.Column>创建时间</Table.Column>
            <Table.Column className="access-actions-head">操作</Table.Column>
          </Table.Header>
          <Table.Body renderEmptyState={() => <p className="access-empty">没有匹配的记录</p>}>
            {roles.map((role) => (
              <Table.Row key={role.id} id={role.id} textValue={role.name}>
                <Table.Cell>
                  <span className="access-name">{role.name}</span>
                </Table.Cell>
                <Table.Cell>
                  {role.description ? role.description : <span className="access-muted">—</span>}
                </Table.Cell>
                <Table.Cell>
                  <span className="access-permissions">{role.permissions.length} 项</span>
                </Table.Cell>
                <Table.Cell>{role.member_count ?? 0} 人</Table.Cell>
                <Table.Cell>{formatAccessDate(role.created_at)}</Table.Cell>
                <Table.Cell>
                  <RoleRowActions
                    role={role}
                    canEdit={canEdit}
                    canDelete={canDelete}
                    onEdit={onEdit}
                    onDelete={onDelete}
                  />
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table.Content>
      </Table.ScrollContainer>
    </Table>
  );
}
