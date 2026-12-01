import {
  Button,
  Disclosure,
  Form,
  Input,
  Label,
  ListBox,
  Modal,
  Select,
  TextField,
} from "@heroui/react";
import { IconChevronUp, IconSearch } from "@tabler/icons-react";
import type { RefObject } from "react";
import { UiIcon } from "../../components/ui-icon";
import type { AccessEdit, Role } from "./access-types";

const statusOptions = [
  { id: "all", label: "全部状态" },
  { id: "enabled", label: "已启用" },
  { id: "disabled", label: "已禁用" },
] as const;

/** 渲染管理员或角色列表顶部筛选表单。 */
export function AccessFilterBar({
  isUsers,
  roles,
  query,
  roleFilter,
  statusFilter,
  filterToggle,
  onQueryChange,
  onRoleChange,
  onStatusChange,
  onSubmit,
  onReset,
  onCollapse,
}: {
  isUsers: boolean;
  roles: Role[];
  query: string;
  roleFilter: string;
  statusFilter: string;
  filterToggle: RefObject<HTMLButtonElement | null>;
  onQueryChange: (value: string) => void;
  onRoleChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onSubmit: () => void;
  onReset: () => void;
  onCollapse: () => void;
}) {
  return (
    <Disclosure.Content>
      <Disclosure.Body className="system-filter-body">
        <Form
          className="system-filter"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          <TextField value={query} onChange={onQueryChange}>
            <Label>{isUsers ? "账号 / 用户ID" : "角色名称 / 备注"}</Label>
            <Input placeholder={isUsers ? "请输入账号或用户ID" : "请输入角色名称或备注"} />
          </TextField>
          {isUsers && (
            <>
              <Select
                aria-label="角色筛选"
                value={roleFilter}
                onChange={(value) => {
                  if (typeof value === "string") onRoleChange(value);
                }}
              >
                <Label>角色</Label>
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    <ListBox.Item id="all" textValue="全部角色">
                      全部角色
                      <ListBox.ItemIndicator />
                    </ListBox.Item>
                    {roles.map((role) => (
                      <ListBox.Item key={role.id} id={role.id} textValue={role.name}>
                        {role.name}
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>
              <Select
                aria-label="状态筛选"
                value={statusFilter}
                onChange={(value) => {
                  if (typeof value === "string") onStatusChange(value);
                }}
              >
                <Label>状态</Label>
                <Select.Trigger>
                  <Select.Value />
                  <Select.Indicator />
                </Select.Trigger>
                <Select.Popover>
                  <ListBox>
                    {statusOptions.map((item) => (
                      <ListBox.Item key={item.id} id={item.id} textValue={item.label}>
                        {item.label}
                        <ListBox.ItemIndicator />
                      </ListBox.Item>
                    ))}
                  </ListBox>
                </Select.Popover>
              </Select>
            </>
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
              size="sm"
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

/** 渲染停用管理员或删除角色的二次确认弹窗。 */
export function AccessDeleteModal({
  isUsers,
  deleting,
  isOpen,
  pending,
  onClose,
  onConfirm,
}: {
  isUsers: boolean;
  deleting: AccessEdit;
  isOpen: boolean;
  pending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal.Backdrop
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <Modal.Container size="sm">
        <Modal.Dialog>
          <Modal.Header>
            <Modal.Heading>{isUsers ? "停用管理员" : "删除角色"}</Modal.Heading>
          </Modal.Header>
          <Modal.Body>
            {isUsers
              ? `停用「${deleting.user?.account ?? ""}」并撤销其登录会话？`
              : `删除角色「${deleting.role?.name ?? ""}」？已绑定用户的角色不能删除，请先为用户更换角色。`}
          </Modal.Body>
          <Modal.Footer>
            <Button variant="tertiary" isDisabled={pending} onPress={onClose}>
              取消
            </Button>
            <Button variant="danger" isPending={pending} onPress={onConfirm}>
              确认{isUsers ? "停用" : "删除"}
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}
