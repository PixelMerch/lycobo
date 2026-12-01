import { Button, Disclosure, Form, Input, Label, Modal, TextField, toast } from "@heroui/react";
import { IconChevronUp, IconPlus, IconRefresh, IconSearch } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type RefObject, useRef, useState } from "react";
import { ManagementListHeader } from "../../components/management-list-header";
import { PageLoading } from "../../components/page-loading";
import { UiIcon } from "../../components/ui-icon";
import { usePermission } from "../auth/session";
import { managementRequest } from "../model-services/client";
import { useOverlayPayload } from "../navigation-motion/use-overlay-payload";
import { type MenuEntry, menuListSchema } from "./menu-client";
import { MenuDrawer } from "./menu-drawer";
import { MenuTable, type MenuTreeRow } from "./menu-table";
import "./access.css";

function collectMatchedMenuIds(entries: MenuEntry[], search: string) {
  const keyword = search.trim().toLowerCase();
  const keep = new Set<string>();
  for (const row of entries) {
    if (!`${row.title} ${row.permission}`.toLowerCase().includes(keyword)) continue;
    keep.add(row.id);
    let parent = entries.find((e) => e.id === row.parent_id);
    while (parent) {
      keep.add(parent.id);
      parent = entries.find((e) => e.id === parent?.parent_id);
    }
  }
  return keep;
}

function buildMenuTreeRows(
  entries: MenuEntry[],
  search: string,
  collapsed: Set<string>,
): MenuTreeRow[] {
  const keep = collectMatchedMenuIds(entries, search);
  const walk = (parentId: string | null, depth: number): MenuTreeRow[] =>
    entries
      .filter((r) => r.parent_id === parentId && keep.has(r.id))
      .flatMap((row) => [
        { row, depth },
        ...(!collapsed.has(row.id) || search ? walk(row.id, depth + 1) : []),
      ]);
  return walk(null, 0);
}

function MenuFilterBar({
  query,
  filterToggle,
  onQueryChange,
  onSubmit,
  onReset,
  onCollapse,
}: {
  query: string;
  filterToggle: RefObject<HTMLButtonElement | null>;
  onQueryChange: (value: string) => void;
  onSubmit: () => void;
  onReset: () => void;
  onCollapse: () => void;
}) {
  return (
    <Disclosure.Content>
      <Disclosure.Body className="system-filter-body">
        <Form
          className="system-filter"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
        >
          <TextField value={query} onChange={onQueryChange}>
            <Label>菜单名称 / 权限标识</Label>
            <Input placeholder="请输入关键词" />
          </TextField>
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

function MenuDeleteModal({
  deleting,
  isOpen,
  pending,
  onClose,
  onConfirm,
}: {
  deleting: MenuEntry;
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
            <Modal.Heading>删除菜单</Modal.Heading>
          </Modal.Header>
          <Modal.Body>
            确认删除「{deleting.title}
            」？含下级的目录或菜单须先删除下级，删除入口不会删除页面业务数据或撤销角色授权。
          </Modal.Body>
          <Modal.Footer>
            <Button variant="tertiary" onPress={onClose} isDisabled={pending}>
              取消
            </Button>
            <Button variant="danger" onPress={onConfirm} isPending={pending}>
              确认删除
            </Button>
          </Modal.Footer>
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

function useMenuMutations(
  editRowId: string | undefined,
  onSaved: () => void,
  onRemoved: () => void,
) {
  const client = useQueryClient();
  const invalidate = () => {
    void client.invalidateQueries({ queryKey: ["admin-menus"] });
    void client.invalidateQueries({ queryKey: ["admin-navigation"] });
  };
  const save = useMutation({
    mutationFn: (body: unknown) =>
      managementRequest(`access/menus${editRowId ? `/${editRowId}` : ""}`, body),
    onSuccess: () => {
      onSaved();
      toast.success("菜单配置已保存");
      invalidate();
    },
  });
  const remove = useMutation({
    mutationFn: (id: string) => managementRequest(`access/menus/${id}/delete`, {}),
    onSuccess: () => {
      onRemoved();
      toast.success("菜单已删除");
      invalidate();
    },
  });
  return { save, remove };
}

function MenuHeaderActions({
  hasCollapsed,
  canCreate,
  filtersExpanded,
  filterToggle,
  onToggleAll,
  onCreate,
  onRefresh,
}: {
  hasCollapsed: boolean;
  canCreate: boolean;
  filtersExpanded: boolean;
  filterToggle: RefObject<HTMLButtonElement | null>;
  onToggleAll: () => void;
  onCreate: () => void;
  onRefresh: () => void;
}) {
  return (
    <>
      <Button variant="secondary" onPress={onToggleAll}>
        {hasCollapsed ? "展开全部" : "收起全部"}
      </Button>
      {canCreate && (
        <Button variant="primary" onPress={onCreate}>
          <UiIcon icon={IconPlus} size={14} />
          新增菜单
        </Button>
      )}
      <Disclosure.Heading className="system-filter-heading">
        <Button
          ref={filterToggle}
          slot="trigger"
          isIconOnly
          size="sm"
          variant={filtersExpanded ? "secondary" : "ghost"}
          aria-label={filtersExpanded ? "隐藏筛选条件" : "显示筛选条件"}
        >
          <UiIcon icon={IconSearch} size={18} />
        </Button>
      </Disclosure.Heading>
      <Button isIconOnly variant="ghost" aria-label="刷新菜单" onPress={onRefresh}>
        <UiIcon icon={IconRefresh} size={18} />
      </Button>
    </>
  );
}

/** 管理后台导航目录、页面及按钮权限。 */
export default function MenuManagement() {
  const can = usePermission();
  const [filtersExpanded, setFiltersExpanded] = useState(true);
  const filterToggle = useRef<HTMLButtonElement>(null);
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const {
    value: edit,
    setValue: setEdit,
    isOpen: editOpen,
    revision: editRevision,
  } = useOverlayPayload<{ row?: MenuEntry; parentId: string | null }>();
  const {
    value: deleting,
    setValue: setDeleting,
    isOpen: deleteOpen,
  } = useOverlayPayload<MenuEntry>();
  const list = useQuery({
    queryKey: ["admin-menus"],
    queryFn: async () => menuListSchema.parse(await managementRequest("access/menus")),
  });
  const { save, remove } = useMenuMutations(
    edit?.row?.id,
    () => setEdit(null),
    () => setDeleting(null),
  );
  const entries = list.data?.entries ?? [];
  const rows = buildMenuTreeRows(entries, search, collapsed);
  const toggleCollapse = (id: string) =>
    setCollapsed((old) => {
      const next = new Set(old);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <Disclosure
      className={`system-page system-filter-disclosure ${filtersExpanded ? "" : "is-filter-collapsed"}`}
      isExpanded={filtersExpanded}
      onExpandedChange={setFiltersExpanded}
    >
      <MenuFilterBar
        query={query}
        filterToggle={filterToggle}
        onQueryChange={setQuery}
        onSubmit={() => setSearch(query)}
        onReset={() => {
          setQuery("");
          setSearch("");
        }}
        onCollapse={() => setFiltersExpanded(false)}
      />
      <section className="access-page system-list">
        <ManagementListHeader
          title="菜单列表"
          description="管理页面入口、目录层级与按钮资源"
          actions={
            <MenuHeaderActions
              hasCollapsed={collapsed.size > 0}
              canCreate={can("menus:create")}
              filtersExpanded={filtersExpanded}
              filterToggle={filterToggle}
              onToggleAll={() =>
                setCollapsed(collapsed.size ? new Set() : new Set(entries.map((r) => r.id)))
              }
              onCreate={() => setEdit({ parentId: null })}
              onRefresh={() => void list.refetch()}
            />
          }
        />
        {list.isPending && <PageLoading inline label="正在加载菜单" />}
        {list.isError && <Button onPress={() => void list.refetch()}>重新加载</Button>}
        {!list.isPending && !list.isError && (
          <MenuTable
            rows={rows}
            entries={entries}
            targets={list.data?.targets ?? []}
            collapsed={collapsed}
            canCreate={can("menus:create")}
            canEdit={can("menus:edit")}
            canDelete={can("menus:delete")}
            onToggleCollapse={toggleCollapse}
            onAddChild={(parentId) => setEdit({ parentId })}
            onEdit={(row) => setEdit({ row, parentId: row.parent_id })}
            onDelete={setDeleting}
          />
        )}
        <div className="system-table-footer">
          共 {entries.length} 项 · 目录、菜单和按钮按层级展示
        </div>
      </section>
      {edit && list.data && (
        <MenuDrawer
          key={editRevision}
          isOpen={editOpen}
          data={list.data}
          row={edit.row}
          parentId={edit.parentId}
          pending={save.isPending}
          onClose={() => setEdit(null)}
          onSave={(body) => save.mutate(body)}
        />
      )}
      {deleting && (
        <MenuDeleteModal
          deleting={deleting}
          isOpen={deleteOpen}
          pending={remove.isPending}
          onClose={() => setDeleting(null)}
          onConfirm={() => remove.mutate(deleting.id)}
        />
      )}
    </Disclosure>
  );
}
