import {
  Button,
  Drawer,
  FieldError,
  Form,
  Input,
  Label,
  ListBox,
  Select,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
} from "@heroui/react";
import { IconX } from "@tabler/icons-react";
import { useState } from "react";
import { UiIcon } from "../../components/ui-icon";
import type { MenuEntry, MenuList } from "./menu-client";

/** 菜单项类型显示名称映射。 */
export const MENU_TYPE_LABELS = { directory: "目录", menu: "菜单", button: "按钮" } as const;

const MENU_ICON_OPTIONS = [
  { id: "home", label: "首页" },
  { id: "users", label: "用户" },
  { id: "shield", label: "权限" },
  { id: "menu", label: "菜单" },
  { id: "settings", label: "设置" },
  { id: "activity", label: "状态" },
  { id: "folder", label: "目录" },
] as const;

function resolveMenuPermission(
  type: MenuEntry["type"],
  target: string,
  permission: string,
  data: MenuList,
) {
  if (type === "directory") return "";
  if (type === "menu") return data.targets.find((t) => t.id === target)?.permission ?? "";
  return permission;
}

function MenuBindingFields({
  data,
  row,
  type,
  parentKey,
  target,
  permission,
  onParentChange,
  onTargetChange,
  onPermissionChange,
}: {
  data: MenuList;
  row: MenuEntry | undefined;
  type: MenuEntry["type"];
  parentKey: string;
  target: string;
  permission: string;
  onParentChange: (value: string) => void;
  onTargetChange: (value: string) => void;
  onPermissionChange: (value: string) => void;
}) {
  const selectedParent = data.entries.find((e) => e.id === parentKey);
  const buttons = data.modules?.find((m) => m.id === selectedParent?.permission)?.actions ?? [];
  const options = data.entries.filter(
    (e) => e.id !== row?.id && (type === "button" ? e.type === "menu" : e.type === "directory"),
  );
  return (
    <>
      <Select
        className="access-field"
        value={parentKey}
        onChange={(v) => {
          if (typeof v === "string") onParentChange(v);
        }}
        isDisabled={!!row?.protected}
      >
        <Label>上级菜单</Label>
        <Select.Trigger>
          <Select.Value />
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox>
            {type !== "button" && (
              <ListBox.Item id="root" textValue="顶级菜单">
                顶级菜单
                <ListBox.ItemIndicator />
              </ListBox.Item>
            )}
            {options.map((e) => (
              <ListBox.Item id={e.id} key={e.id} textValue={e.title}>
                {e.title}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ))}
          </ListBox>
        </Select.Popover>
      </Select>
      {type === "menu" && (
        <Select
          className="access-field"
          value={target}
          isDisabled={!!row?.protected}
          onChange={(v) => {
            if (typeof v === "string") onTargetChange(v);
          }}
        >
          <Label>页面绑定</Label>
          <Select.Trigger>
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              {data.targets.map((t) => (
                <ListBox.Item id={t.id} key={t.id} textValue={t.label}>
                  {t.label}
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>
      )}
      {type === "button" && (
        <Select
          className="access-field"
          isRequired
          value={permission || null}
          onChange={(v) => {
            if (typeof v === "string") onPermissionChange(v);
          }}
          placeholder="选择已实现的按钮操作"
        >
          <Label>权限标识</Label>
          <Select.Trigger>
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              {buttons.map((a) => (
                <ListBox.Item
                  id={`${selectedParent?.permission}:${a.id}`}
                  key={a.id}
                  textValue={a.label}
                >
                  {a.label}（{selectedParent?.permission}:{a.id}）
                  <ListBox.ItemIndicator />
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>
      )}
    </>
  );
}

function MenuDisplayFields({
  row,
  icon,
  visible,
  onIconChange,
  onVisibleChange,
}: {
  row: MenuEntry | undefined;
  icon: string;
  visible: boolean;
  onIconChange: (value: string) => void;
  onVisibleChange: (value: boolean) => void;
}) {
  return (
    <>
      <Select
        className="access-field"
        value={icon}
        onChange={(v) => {
          if (typeof v === "string") onIconChange(v);
        }}
      >
        <Label>菜单图标</Label>
        <Select.Trigger>
          <Select.Value />
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox>
            {MENU_ICON_OPTIONS.map((item) => (
              <ListBox.Item key={item.id} id={item.id} textValue={item.label}>
                {item.label}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ))}
          </ListBox>
        </Select.Popover>
      </Select>
      <TextField
        className="access-field"
        name="sortOrder"
        type="number"
        isRequired
        defaultValue={String(row?.sort_order ?? 10)}
      >
        <Label>排序</Label>
        <div className="access-field-body">
          <Input min={0} max={9999} step={1} />
          <FieldError />
        </div>
      </TextField>
      <div className="access-field">
        <span className="label">显示状态</span>
        <ToggleButtonGroup
          size="sm"
          aria-label="显示状态"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[visible ? "show" : "hide"]}
          isDisabled={!!row?.protected}
          onSelectionChange={(keys) => onVisibleChange(keys.has("show"))}
        >
          <ToggleButton id="show">显示</ToggleButton>
          <ToggleButton id="hide">隐藏</ToggleButton>
        </ToggleButtonGroup>
      </div>
      <p className="access-muted menu-binding-note">
        页面与按钮绑定已实现的功能，配置菜单不会扩大角色权限。
      </p>
    </>
  );
}

/** 渲染菜单新增与编辑抽屉。 */
export function MenuDrawer({
  isOpen,
  data,
  row,
  parentId,
  pending,
  onSave,
  onClose,
}: {
  data: MenuList;
  isOpen: boolean;
  row: MenuEntry | undefined;
  parentId: string | null;
  pending: boolean;
  onSave: (body: unknown) => void;
  onClose: () => void;
}) {
  const parent = data.entries.find((e) => e.id === parentId);
  const [type, setType] = useState(row?.type ?? (parent?.type === "menu" ? "button" : "directory"));
  const [parentKey, setParentKey] = useState(parentId ?? "root");
  const [target, setTarget] = useState(row?.page_id ?? data.targets[0]?.id ?? "overview");
  const [permission, setPermission] = useState(row?.permission ?? "");
  const [icon, setIcon] = useState(row?.icon ?? "menu");
  const [visible, setVisible] = useState(row ? !!row.visible : true);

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
              onSubmit={(e) => {
                e.preventDefault();
                const form = new FormData(e.currentTarget);
                onSave({
                  title: String(form.get("title")).trim(),
                  parentId: parentKey === "root" ? null : parentKey,
                  type,
                  pageId: type === "menu" ? target : null,
                  permission: resolveMenuPermission(type, target, permission, data),
                  icon,
                  sortOrder: Number(form.get("sortOrder")),
                  visible,
                });
              }}
            >
              <Drawer.Header className="access-drawer-header">
                <Drawer.Heading>{row ? "编辑菜单" : "新增菜单"}</Drawer.Heading>
                <Button
                  variant="ghost"
                  isIconOnly
                  aria-label="关闭菜单编辑"
                  onPress={onClose}
                  isDisabled={pending}
                >
                  <UiIcon icon={IconX} size={18} />
                </Button>
              </Drawer.Header>
              <Drawer.Body className="access-drawer-body">
                <TextField
                  className="access-field"
                  name="title"
                  isRequired
                  defaultValue={row?.title ?? ""}
                >
                  <Label>菜单名称</Label>
                  <div className="access-field-body">
                    <Input placeholder="请输入菜单名称" maxLength={40} />
                    <FieldError />
                  </div>
                </TextField>
                <div className="access-field">
                  <span className="label">菜单类型</span>
                  <ToggleButtonGroup
                    size="sm"
                    aria-label="菜单类型"
                    selectionMode="single"
                    disallowEmptySelection
                    selectedKeys={[type]}
                    isDisabled={!!row?.protected}
                    onSelectionChange={(keys) => {
                      const key = [...keys][0];
                      if (key === "directory" || key === "menu" || key === "button") {
                        setType(key);
                        setParentKey("root");
                        setPermission("");
                      }
                    }}
                  >
                    {Object.entries(MENU_TYPE_LABELS).map(([id, label]) => (
                      <ToggleButton key={id} id={id}>
                        {label}
                      </ToggleButton>
                    ))}
                  </ToggleButtonGroup>
                </div>
                <MenuBindingFields
                  data={data}
                  row={row}
                  type={type}
                  parentKey={parentKey}
                  target={target}
                  permission={permission}
                  onParentChange={(value) => {
                    setParentKey(value);
                    setPermission("");
                  }}
                  onTargetChange={setTarget}
                  onPermissionChange={setPermission}
                />
                <MenuDisplayFields
                  row={row}
                  icon={icon}
                  visible={visible}
                  onIconChange={setIcon}
                  onVisibleChange={setVisible}
                />
              </Drawer.Body>
              <Drawer.Footer className="access-drawer-footer">
                <Button variant="tertiary" onPress={onClose} isDisabled={pending}>
                  取消
                </Button>
                <Button variant="primary" type="submit" isPending={pending}>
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
