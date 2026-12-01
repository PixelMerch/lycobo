import {
  Button,
  Checkbox,
  Drawer,
  Form,
  Input,
  Label,
  Switch,
  TextArea,
  TextField,
} from "@heroui/react";
import { IconCheck, IconPower, IconX } from "@tabler/icons-react";
import { useState } from "react";
import { UiIcon } from "../../components/ui-icon";
import type { AccessEdit, Modules, Role } from "./access-types";
import { PermissionTree } from "./permission-tree";

function UserDrawerFields({
  edit,
  roles,
  selected,
  enabled,
  canStatus,
  onEnabledChange,
  onToggleRole,
}: {
  edit: AccessEdit;
  roles: Role[];
  selected: Set<string>;
  enabled: boolean;
  canStatus: boolean;
  onEnabledChange: (enabled: boolean) => void;
  onToggleRole: (id: string, checked: boolean) => void;
}) {
  return (
    <>
      <TextField
        name="account"
        isRequired
        defaultValue={edit.user?.account ?? ""}
        className="access-field"
      >
        <Label>用户账号</Label>
        <div className="access-field-body">
          <Input placeholder="请输入" autoComplete="username" maxLength={64} />
        </div>
      </TextField>
      <TextField name="password" type="password" isRequired={!edit.id} className="access-field">
        <Label>{edit.id ? "新密码" : "密码"}</Label>
        <div className="access-field-body">
          <Input
            placeholder={edit.id ? "留空则保持不变" : "请输入"}
            autoComplete="new-password"
            maxLength={256}
          />
        </div>
      </TextField>
      <div className="access-field">
        <span className="label">状态</span>
        <div className="access-field-body">
          <Switch
            size="md"
            aria-label="状态"
            isSelected={enabled}
            onChange={onEnabledChange}
            isDisabled={!!edit.user?.is_super_admin || (!canStatus && !!edit.id)}
          >
            <Switch.Content>
              <Switch.Control>
                <Switch.Thumb>
                  <Switch.Icon>
                    <UiIcon icon={enabled ? IconCheck : IconPower} size={14} />
                  </Switch.Icon>
                </Switch.Thumb>
              </Switch.Control>
              {enabled ? "已启用" : "已禁用"}
            </Switch.Content>
          </Switch>
        </div>
      </div>
      <div className="access-field">
        <span className="label">角色</span>
        <div className="access-field-body access-roles">
          {roles.length === 0 ? (
            <p className="access-muted">尚未创建角色</p>
          ) : (
            roles.map((role) => (
              <Checkbox
                key={role.id}
                className="access-check"
                isSelected={selected.has(role.id)}
                onChange={(checked) => onToggleRole(role.id, checked)}
              >
                <Checkbox.Content>
                  <Checkbox.Control>
                    <Checkbox.Indicator />
                  </Checkbox.Control>
                  {role.name}
                </Checkbox.Content>
              </Checkbox>
            ))
          )}
        </div>
      </div>
    </>
  );
}

function buildAccessPayload(
  isUsers: boolean,
  data: FormData,
  enabled: boolean,
  selected: Set<string>,
) {
  if (isUsers) {
    const password = data.get("password");
    return {
      account: String(data.get("account")),
      ...(password ? { password: String(password) } : {}),
      enabled,
      roleIds: [...selected],
    };
  }
  return {
    name: String(data.get("name")),
    description: String(data.get("description") ?? ""),
    permissions: [...selected],
  };
}

/** 渲染管理员或角色的新增与编辑抽屉。 */
export function AccessDrawer({
  isOpen,
  kind,
  edit,
  roles,
  modules,
  canStatus,
  pending,
  onSave,
  onClose,
}: {
  kind: "users" | "roles";
  edit: AccessEdit;
  isOpen: boolean;
  roles: Role[];
  modules: Modules;
  canStatus: boolean;
  pending: boolean;
  onSave: (body: unknown) => void;
  onClose: () => void;
}) {
  const isUsers = kind === "users";
  const [selected, setSelected] = useState(
    new Set(edit.user?.role_ids ?? edit.role?.permissions ?? []),
  );
  const [enabled, setEnabled] = useState(!edit.user?.disabled_at);
  const title = `${edit.id ? "编辑" : "新增"}${isUsers ? "用户" : "角色"}`;
  const toggleRole = (id: string, checked: boolean) =>
    setSelected((old) => {
      const next = new Set(old);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });

  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open && !pending) onClose();
      }}
    >
      <Drawer.Backdrop>
        <Drawer.Content placement="right" className="access-drawer">
          <Drawer.Dialog>
            <Form
              className="access-form"
              onSubmit={(event) => {
                event.preventDefault();
                onSave(
                  buildAccessPayload(isUsers, new FormData(event.currentTarget), enabled, selected),
                );
              }}
            >
              <Drawer.Header className="access-drawer-header">
                <Drawer.Heading>{title}</Drawer.Heading>
                <Button
                  slot="close"
                  isIconOnly
                  variant="ghost"
                  className="access-drawer-close"
                  aria-label="关闭"
                >
                  <UiIcon icon={IconX} size={18} />
                </Button>
              </Drawer.Header>
              <Drawer.Body className="access-drawer-body">
                {isUsers ? (
                  <UserDrawerFields
                    edit={edit}
                    roles={roles}
                    selected={selected}
                    enabled={enabled}
                    canStatus={canStatus}
                    onEnabledChange={setEnabled}
                    onToggleRole={toggleRole}
                  />
                ) : (
                  <>
                    <TextField
                      name="name"
                      isRequired
                      defaultValue={edit.role?.name ?? ""}
                      className="access-field"
                    >
                      <Label>角色名称</Label>
                      <div className="access-field-body">
                        <Input placeholder="请输入" maxLength={80} />
                      </div>
                    </TextField>
                    <TextField
                      name="description"
                      defaultValue={edit.role?.description ?? ""}
                      className="access-field"
                    >
                      <Label>备注</Label>
                      <div className="access-field-body">
                        <TextArea placeholder="请输入" maxLength={300} rows={3} />
                      </div>
                    </TextField>
                    <div className="access-field">
                      <span className="label">授权</span>
                      <div className="access-field-body">
                        <PermissionTree
                          modules={modules}
                          selected={selected}
                          onChange={setSelected}
                        />
                      </div>
                    </div>
                  </>
                )}
              </Drawer.Body>
              <Drawer.Footer className="access-drawer-footer">
                <Button type="button" variant="tertiary" isDisabled={pending} onPress={onClose}>
                  取消
                </Button>
                <Button type="submit" variant="primary" isPending={pending}>
                  确认
                </Button>
              </Drawer.Footer>
            </Form>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </Drawer>
  );
}
