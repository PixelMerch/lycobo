import { Button, Checkbox } from "@heroui/react";
import {
  IconActivity,
  IconBuilding,
  IconChevronDown,
  IconChevronRight,
  IconHome,
  IconSettings,
  IconShieldLock,
  IconUsers,
  type TablerIcon,
} from "@tabler/icons-react";
import { useId, useMemo, useState } from "react";
import { UiIcon } from "../../components/ui-icon";
import type { Modules } from "./access-types";

const moduleIcons: Record<string, TablerIcon> = {
  overview: IconHome,
  users: IconUsers,
  permissions: IconShieldLock,
  "model-services": IconSettings,
  system: IconActivity,
  organization: IconBuilding,
};
const moduleIcon = (id: string) => moduleIcons[id] ?? IconShieldLock;

function PermissionTreeModule({
  baseId,
  module,
  selected,
  isCollapsed,
  onToggleCollapse,
  onToggleModule,
  onToggleAction,
}: {
  baseId: string;
  module: Modules[number];
  selected: Set<string>;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onToggleModule: (checked: boolean) => void;
  onToggleAction: (actionId: string, checked: boolean) => void;
}) {
  const keys = module.actions.map((a) => `${module.id}:${a.id}`);
  const checkedActions = keys.filter((key) => selected.has(key)).length;
  const allActions = keys.length > 0 && checkedActions === keys.length;
  const isChecked = selected.has(module.id) && allActions;
  return (
    <div className="access-tree-module">
      <div className="access-tree-row">
        <button
          type="button"
          className="access-tree-toggle"
          aria-label={`${isCollapsed ? "展开" : "收起"}${module.label}`}
          aria-expanded={!isCollapsed}
          disabled={module.actions.length === 0}
          onClick={onToggleCollapse}
        >
          <UiIcon icon={isCollapsed ? IconChevronRight : IconChevronDown} size={14} />
        </button>
        <Checkbox
          className="access-check"
          id={`${baseId}-${module.id}`}
          isSelected={isChecked}
          isIndeterminate={!isChecked && (checkedActions > 0 || selected.has(module.id))}
          onChange={onToggleModule}
        >
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            <span className="access-tree-label">
              <UiIcon icon={moduleIcon(module.id)} size={14} />
              {module.label}
            </span>
          </Checkbox.Content>
        </Checkbox>
      </div>
      {!isCollapsed && module.actions.length > 0 && (
        <div className="access-tree-actions">
          {module.actions.map((action) => (
            <Checkbox
              key={action.id}
              className="access-check"
              isSelected={selected.has(`${module.id}:${action.id}`)}
              isDisabled={!selected.has(module.id)}
              onChange={(checked) => onToggleAction(action.id, checked)}
            >
              <Checkbox.Content>
                <Checkbox.Control>
                  <Checkbox.Indicator />
                </Checkbox.Control>
                {action.label}
              </Checkbox.Content>
            </Checkbox>
          ))}
        </div>
      )}
    </div>
  );
}

/** 渲染角色授权模块与按钮权限勾选树。 */
export function PermissionTree({
  modules,
  selected,
  onChange,
}: {
  modules: Modules;
  selected: Set<string>;
  onChange: (next: Set<string>) => void;
}) {
  const baseId = useId();
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const actionKeys = useMemo(
    () => modules.flatMap((module) => module.actions.map((action) => `${module.id}:${action.id}`)),
    [modules],
  );
  const allChecked =
    selected.size > 0 &&
    modules.every((module) => selected.has(module.id)) &&
    actionKeys.every((key) => selected.has(key));

  const setModule = (module: Modules[number], checked: boolean) => {
    const next = new Set(selected);
    for (const key of [module.id, ...module.actions.map((action) => `${module.id}:${action.id}`)]) {
      if (checked) next.add(key);
      else next.delete(key);
    }
    onChange(next);
  };
  const setAction = (moduleId: string, actionId: string, checked: boolean) => {
    const next = new Set(selected);
    const key = `${moduleId}:${actionId}`;
    if (checked) {
      next.add(key);
      next.add(moduleId);
    } else {
      next.delete(key);
    }
    onChange(next);
  };
  const toggleAll = (checked: boolean) => {
    if (!checked) {
      onChange(new Set());
      return;
    }
    onChange(new Set([...modules.map((m) => m.id), ...actionKeys]));
  };
  const toggleCollapse = (moduleId: string) =>
    setCollapsed((old) => {
      const next = new Set(old);
      if (next.has(moduleId)) next.delete(moduleId);
      else next.add(moduleId);
      return next;
    });

  return (
    <div className="access-tree">
      <div className="access-tree-toolbar">
        <Checkbox
          className="access-check"
          isSelected={allChecked}
          isIndeterminate={!allChecked && selected.size > 0}
          onChange={toggleAll}
        >
          <Checkbox.Content>
            <Checkbox.Control>
              <Checkbox.Indicator />
            </Checkbox.Control>
            全选
          </Checkbox.Content>
        </Checkbox>
        <Button
          variant="ghost"
          onPress={() =>
            setCollapsed(collapsed.size > 0 ? new Set() : new Set(modules.map((m) => m.id)))
          }
        >
          {collapsed.size > 0 ? "展开全部" : "收起全部"}
        </Button>
      </div>
      {modules.map((module) => (
        <PermissionTreeModule
          key={module.id}
          baseId={baseId}
          module={module}
          selected={selected}
          isCollapsed={collapsed.has(module.id)}
          onToggleCollapse={() => toggleCollapse(module.id)}
          onToggleModule={(checked) => setModule(module, checked)}
          onToggleAction={(actionId, checked) => setAction(module.id, actionId, checked)}
        />
      ))}
    </div>
  );
}
