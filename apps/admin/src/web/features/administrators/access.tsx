import { Button, Disclosure, toast } from "@heroui/react";
import { IconPlus, IconRefresh, IconSearch } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type RefObject, useRef, useState } from "react";
import { z } from "zod";
import { ManagementListHeader } from "../../components/management-list-header";
import { PageLoading } from "../../components/page-loading";
import { UiIcon } from "../../components/ui-icon";
import { ListPagination } from "../access/list-pagination";
import { usePermission } from "../auth/session";
import { managementRequest } from "../model-services/client";
import { useOverlayPayload } from "../navigation-motion/use-overlay-payload";
import { AccessDrawer } from "./access-drawer";
import { AccessDeleteModal, AccessFilterBar } from "./access-filters";
import { AccessRolesTable, AccessUsersTable } from "./access-tables";
import {
  type AccessEdit,
  type AccessFilters,
  filterAccessRoles,
  filterAccessUsers,
  modulesSchema,
  type Role,
  roleSchema,
  type User,
  userSchema,
} from "./access-types";
import "./access.css";

function useAccessMutations(
  kind: "users" | "roles",
  edit: AccessEdit | null,
  onSaved: () => void,
  onRemoved: () => void,
) {
  const client = useQueryClient();
  const isUsers = kind === "users";
  const save = useMutation({
    mutationFn: (body: unknown) =>
      managementRequest(`access/${kind}${edit?.id ? `/${edit.id}` : ""}`, body),
    onSuccess: () => {
      onSaved();
      toast.success(edit?.id ? "已保存修改" : "已创建");
      void client.invalidateQueries({ queryKey: ["admin-access"] });
      void client.invalidateQueries({ queryKey: ["admin-session"] });
    },
  });
  const remove = useMutation({
    mutationFn: (target: AccessEdit) => managementRequest(`access/${kind}/${target.id}/delete`, {}),
    onSuccess: () => {
      onRemoved();
      toast.success(isUsers ? "已停用该管理员" : "已删除该角色");
      void client.invalidateQueries({ queryKey: ["admin-access"] });
      void client.invalidateQueries({ queryKey: ["admin-session"] });
    },
  });
  const status = useMutation({
    mutationFn: (user: User) =>
      managementRequest(`access/users/${user.id}/status`, { enabled: !!user.disabled_at }),
    onSuccess: () => {
      toast.success("状态已更新");
      void client.invalidateQueries({ queryKey: ["admin-access"] });
    },
  });
  return { save, remove, status };
}

function useAccessFilterState(tableViewport: RefObject<HTMLDivElement | null>) {
  const [filtersExpanded, setFiltersExpanded] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [roleFilter, setRoleFilter] = useState("all");
  const [filters, setFilters] = useState<AccessFilters>({ query: "", status: "all", role: "all" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const changePage = (nextPage: number) => {
    setPage(nextPage);
    tableViewport.current?.scrollTo({ top: 0 });
  };
  const submit = () => {
    setFilters({ query, status: statusFilter, role: roleFilter });
    changePage(1);
  };
  const reset = () => {
    setQuery("");
    setRoleFilter("all");
    setStatusFilter("all");
    setFilters({ query: "", role: "all", status: "all" });
    changePage(1);
  };
  return {
    filtersExpanded,
    setFiltersExpanded,
    query,
    setQuery,
    statusFilter,
    setStatusFilter,
    roleFilter,
    setRoleFilter,
    filters,
    page,
    pageSize,
    setPageSize,
    changePage,
    submit,
    reset,
  };
}

function AccessTableRegion({
  isUsers,
  pending,
  loaded,
  pageUsers,
  pageRoles,
  roles,
  viewportRef,
  can,
  statusPending,
  onRefetch,
  onToggleStatus,
  onEdit,
  onDelete,
}: {
  isUsers: boolean;
  pending: boolean;
  loaded: boolean;
  pageUsers: User[];
  pageRoles: Role[];
  roles: Role[];
  viewportRef: RefObject<HTMLDivElement | null>;
  can: (permission: string) => boolean;
  statusPending: boolean;
  onRefetch: () => void;
  onToggleStatus: (user: User) => void;
  onEdit: (edit: AccessEdit) => void;
  onDelete: (edit: AccessEdit) => void;
}) {
  if (pending || !loaded) {
    return (
      <div className="access-loading">
        {pending ? (
          <PageLoading label="正在读取" inline />
        ) : (
          <Button onPress={onRefetch}>重新读取</Button>
        )}
      </div>
    );
  }
  if (isUsers) {
    return (
      <AccessUsersTable
        users={pageUsers}
        roles={roles}
        viewportRef={viewportRef}
        canStatus={can("users:status")}
        canEdit={can("users:edit")}
        canDelete={can("users:delete")}
        statusPending={statusPending}
        onToggleStatus={onToggleStatus}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    );
  }
  return (
    <AccessRolesTable
      roles={pageRoles}
      viewportRef={viewportRef}
      canEdit={can("permissions:edit")}
      canDelete={can("permissions:delete")}
      onEdit={onEdit}
      onDelete={onDelete}
    />
  );
}

function AccessListHeader({
  isUsers,
  canCreate,
  filtersExpanded,
  fetching,
  filterToggle,
  onCreate,
  onRefresh,
}: {
  isUsers: boolean;
  canCreate: boolean;
  filtersExpanded: boolean;
  fetching: boolean;
  filterToggle: RefObject<HTMLButtonElement | null>;
  onCreate: () => void;
  onRefresh: () => void;
}) {
  return (
    <ManagementListHeader
      title={isUsers ? "用户列表" : "角色列表"}
      description={isUsers ? "独立后台账号与角色分配" : "角色授权与菜单、按钮访问范围"}
      actions={
        <>
          {canCreate && (
            <Button variant="primary" onPress={onCreate}>
              <UiIcon icon={IconPlus} size={14} />
              新增{isUsers ? "用户" : "角色"}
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
          <Button
            isIconOnly
            variant="ghost"
            aria-label={isUsers ? "刷新用户" : "刷新角色"}
            isDisabled={fetching}
            onPress={onRefresh}
          >
            <UiIcon icon={IconRefresh} size={18} />
          </Button>
        </>
      }
    />
  );
}

function useAccessQuery(kind: "users" | "roles") {
  const isUsers = kind === "users";
  return useQuery({
    queryKey: ["admin-access", kind],
    queryFn: async () => {
      const result = await managementRequest(`access/${kind}`);
      return isUsers
        ? z.object({ users: z.array(userSchema), roles: z.array(roleSchema) }).parse(result)
        : z.object({ roles: z.array(roleSchema), modules: modulesSchema }).parse(result);
    },
  });
}

function extractAccessLists(
  loaded: ReturnType<typeof useAccessQuery>["data"],
  isUsers: boolean,
  filters: AccessFilters,
  page: number,
  pageSize: number,
) {
  const users = loaded && "users" in loaded ? loaded.users : [];
  const roles = loaded?.roles ?? [];
  const modules = loaded && "modules" in loaded ? loaded.modules : [];
  const visibleUsers = filterAccessUsers(users, roles, filters);
  const visibleRoles = filterAccessRoles(roles, filters.query);
  const count = isUsers ? visibleUsers.length : visibleRoles.length;
  const activePage = Math.min(page, Math.max(1, Math.ceil(count / pageSize)));
  const start = (activePage - 1) * pageSize;
  return {
    roles,
    modules,
    count,
    activePage,
    pageUsers: visibleUsers.slice(start, start + pageSize),
    pageRoles: visibleRoles.slice(start, start + pageSize),
  };
}

/** 展示管理员或角色列表并支持授权操作。 */
export default function AdministratorAccess({ kind }: { kind: "users" | "roles" }) {
  const can = usePermission();
  const isUsers = kind === "users";
  const filterToggle = useRef<HTMLButtonElement>(null);
  const tableViewport = useRef<HTMLDivElement>(null);
  const ui = useAccessFilterState(tableViewport);
  const {
    value: edit,
    setValue: setEdit,
    isOpen: editOpen,
    revision: editRevision,
  } = useOverlayPayload<AccessEdit>();
  const {
    value: deleting,
    setValue: setDeleting,
    isOpen: deleteOpen,
  } = useOverlayPayload<AccessEdit>();
  const access = useAccessQuery(kind);
  const { save, remove, status } = useAccessMutations(
    kind,
    edit,
    () => setEdit(null),
    () => setDeleting(null),
  );
  const data = extractAccessLists(access.data, isUsers, ui.filters, ui.page, ui.pageSize);

  return (
    <Disclosure
      className={`system-page system-filter-disclosure ${ui.filtersExpanded ? "" : "is-filter-collapsed"}`}
      isExpanded={ui.filtersExpanded}
      onExpandedChange={ui.setFiltersExpanded}
    >
      <AccessFilterBar
        isUsers={isUsers}
        roles={data.roles}
        query={ui.query}
        roleFilter={ui.roleFilter}
        statusFilter={ui.statusFilter}
        filterToggle={filterToggle}
        onQueryChange={ui.setQuery}
        onRoleChange={ui.setRoleFilter}
        onStatusChange={ui.setStatusFilter}
        onSubmit={ui.submit}
        onReset={ui.reset}
        onCollapse={() => ui.setFiltersExpanded(false)}
      />
      <section className="access-page system-list" aria-label={isUsers ? "用户管理" : "角色管理"}>
        <AccessListHeader
          isUsers={isUsers}
          canCreate={can(`${isUsers ? "users" : "permissions"}:create`)}
          filtersExpanded={ui.filtersExpanded}
          fetching={access.isFetching}
          filterToggle={filterToggle}
          onCreate={() => setEdit({})}
          onRefresh={() => void access.refetch()}
        />
        <AccessTableRegion
          isUsers={isUsers}
          pending={access.isPending}
          loaded={!!access.data}
          pageUsers={data.pageUsers}
          pageRoles={data.pageRoles}
          roles={data.roles}
          viewportRef={tableViewport}
          can={can}
          statusPending={status.isPending}
          onRefetch={() => void access.refetch()}
          onToggleStatus={(user) => status.mutate(user)}
          onEdit={setEdit}
          onDelete={setDeleting}
        />
        <ListPagination
          total={data.count}
          page={data.activePage}
          pageSize={ui.pageSize}
          onChange={ui.changePage}
          onPageSizeChange={(size) => {
            ui.setPageSize(size);
            ui.changePage(1);
          }}
        />
        {edit && (
          <AccessDrawer
            key={editRevision}
            isOpen={editOpen}
            kind={kind}
            edit={edit}
            roles={data.roles}
            modules={data.modules}
            canStatus={can("users:status")}
            pending={save.isPending}
            onSave={(body) => save.mutate(body)}
            onClose={() => setEdit(null)}
          />
        )}
        {deleting && (
          <AccessDeleteModal
            isUsers={isUsers}
            deleting={deleting}
            isOpen={deleteOpen}
            pending={remove.isPending}
            onClose={() => setDeleting(null)}
            onConfirm={() => remove.mutate(deleting)}
          />
        )}
      </section>
    </Disclosure>
  );
}
