import { Button, Disclosure, toast } from "@heroui/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useRef, useState } from "react";
import { PageLoading } from "../../components/page-loading";
import { ListPagination } from "../access/list-pagination";
import { usePermission } from "../auth/session";
import { useOverlayPayload } from "../navigation-motion/use-overlay-payload";
import { managementRequest, type Settings, settingsSchema } from "./client";
import { type ConfigEdit, ConfigEditor } from "./config-editor";
import { ModelCategoryTabs } from "./model-category-tabs";
import { ModelDeleteModal, ModelSectionHeader } from "./model-services-chrome";
import { ModelFilterBar, ModelServicesTable } from "./model-services-table";
import { type ConfigRow, modelTableData } from "./model-table-data";
import { type ModelSection, modelPages } from "./pages";
import { useCatalogReorder } from "./use-catalog-reorder";
import "../administrators/access.css";
import "./model-services.css";

function filterModelRows(
  section: ModelSection,
  rows: ConfigRow[],
  filters: { query: string; category: string },
  catalogCategory: string,
) {
  if (section === "channels" || section === "routes") {
    const keyword = filters.query.toLocaleLowerCase();
    return rows.filter(
      (r) =>
        (filters.category === "all" || r.category === filters.category) &&
        r.search.toLocaleLowerCase().includes(keyword),
    );
  }
  if (section === "catalog") {
    return rows.filter((row) => catalogCategory === "all" || row.category === catalogCategory);
  }
  return rows;
}

function isCreateDisabled(section: ModelSection, settings: Settings) {
  if (section === "providers") return !settings.encryptionReady;
  if (section === "channels") return !settings.catalog.length || !settings.providers.length;
  if (section === "routes") return !settings.channels.length;
  return false;
}

function useModelServiceMutations(
  section: ModelSection,
  edit: ConfigEdit | null,
  onSaved: () => void,
  onRemoved: () => void,
) {
  const client = useQueryClient();
  const refresh = () => void client.invalidateQueries({ queryKey: ["model-services"] });
  const save = useMutation({
    mutationFn: (body: unknown) =>
      managementRequest(`model-management/${edit?.kind}${edit?.id ? `/${edit.id}` : ""}`, body),
    onSuccess: () => {
      onSaved();
      toast.success("配置已保存");
      refresh();
    },
  });
  const remove = useMutation({
    mutationFn: (row: ConfigRow) =>
      managementRequest(
        row.deleteBody
          ? "model-management/routes/delete"
          : `model-management/${section}/${row.id}/delete`,
        row.deleteBody ?? {},
      ),
    onSuccess: () => {
      onRemoved();
      toast.success("配置已删除");
      refresh();
    },
  });
  const test = useMutation({
    mutationFn: (id: string) => managementRequest(`model-management/providers/${id}/test`, {}),
    onSuccess: (value) => {
      const reachable =
        typeof value === "object" &&
        value !== null &&
        "reachable" in value &&
        value.reachable === true;
      toast(reachable ? "连接检查通过；尚未验证付费生成" : "连接检查失败，请检查地址、Key和权限");
    },
  });
  return { save, remove, test };
}

function useModelServicesState() {
  const [expanded, setExpanded] = useState(true);
  const [queryText, setQueryText] = useState("");
  const [category, setCategory] = useState("all");
  const [catalogCategory, setCatalogCategory] = useState("all");
  const [filters, setFilters] = useState({ query: "", category: "all" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [removing, setRemoving] = useState<ConfigRow | null>(null);
  return {
    expanded,
    setExpanded,
    queryText,
    setQueryText,
    category,
    setCategory,
    catalogCategory,
    setCatalogCategory,
    filters,
    setFilters,
    page,
    setPage,
    pageSize,
    setPageSize,
    removing,
    setRemoving,
  };
}

function ModelServicesContent({
  section,
  settings,
  state,
  can,
  fetching,
  testPending,
  reorder,
  onRefetch,
  onOpenEdit,
  onTest,
}: {
  section: ModelSection;
  settings: Settings;
  state: ReturnType<typeof useModelServicesState>;
  can: (permission: string) => boolean;
  fetching: boolean;
  testPending: boolean;
  reorder: ReturnType<typeof useCatalogReorder>;
  onRefetch: () => void;
  onOpenEdit: (value: ConfigEdit) => void;
  onTest: (id: string) => void;
}) {
  const metadata = modelPages.find((p) => p.section === section) ?? modelPages[0];
  const filterToggle = useRef<HTMLButtonElement>(null);
  const table = modelTableData(section, settings);
  const categorized = section === "catalog" || section === "channels" || section === "routes";
  const showFilters = section === "channels" || section === "routes";
  const showPagination = section === "routes";
  const filtered = filterModelRows(section, table.rows, state.filters, state.catalogCategory);
  const activePage = Math.min(state.page, Math.max(1, Math.ceil(filtered.length / state.pageSize)));
  const rows = showPagination
    ? filtered.slice((activePage - 1) * state.pageSize, activePage * state.pageSize)
    : filtered;
  const permission = `model-services:${metadata.resource}`;
  const renderHeader = (controls?: ReactNode) => (
    <ModelSectionHeader
      section={section}
      label={metadata.label}
      description={metadata.description}
      canCreate={can(`${permission}.save`)}
      createDisabled={isCreateDisabled(section, settings)}
      showFilters={showFilters}
      expanded={state.expanded}
      fetching={fetching}
      filterToggle={filterToggle}
      controls={controls}
      onCreate={() => onOpenEdit({ kind: section })}
      onRefresh={onRefetch}
    />
  );
  const tableContent = (
    <ModelServicesTable
      section={section}
      label={metadata.label}
      columns={table.columns}
      rows={rows}
      canReorder={section === "catalog" && can("model-services:catalog.save")}
      canTest={can("model-services:test")}
      canSave={can(`${permission}.save`)}
      canDelete={can(`${permission}.delete`)}
      testPending={testPending}
      reorder={reorder}
      onTest={onTest}
      onEdit={onOpenEdit}
      onRemove={state.setRemoving}
    />
  );

  return (
    <>
      {showFilters && (
        <ModelFilterBar
          label={metadata.label}
          categorized={categorized}
          queryText={state.queryText}
          category={state.category}
          filterToggle={filterToggle}
          onQueryChange={state.setQueryText}
          onCategoryChange={state.setCategory}
          onSubmit={() => {
            state.setFilters({ query: state.queryText.trim(), category: state.category });
            state.setPage(1);
          }}
          onReset={() => {
            state.setQueryText("");
            state.setCategory("all");
            state.setFilters({ query: "", category: "all" });
            state.setPage(1);
          }}
          onCollapse={() => state.setExpanded(false)}
        />
      )}
      <section
        className="model-services access-page system-list"
        aria-label={`${metadata.label}管理`}
      >
        {section === "catalog" ? (
          <ModelCategoryTabs
            header={renderHeader}
            value={state.catalogCategory}
            onChange={state.setCatalogCategory}
          >
            {tableContent}
          </ModelCategoryTabs>
        ) : (
          <>
            {renderHeader()}
            {tableContent}
          </>
        )}
        {showPagination && (
          <ListPagination
            total={filtered.length}
            page={activePage}
            pageSize={state.pageSize}
            onChange={state.setPage}
            onPageSizeChange={(size) => {
              state.setPageSize(size);
              state.setPage(1);
            }}
          />
        )}
      </section>
    </>
  );
}

/** 组合模型配置查询、筛选和管理操作。 */
export default function ModelServices({ section = "providers" }: { section?: ModelSection }) {
  const metadata = modelPages.find((p) => p.section === section) ?? modelPages[0];
  const can = usePermission();
  const state = useModelServicesState();
  const query = useQuery({
    queryKey: ["model-services"],
    queryFn: async () => settingsSchema.parse(await managementRequest("model-management/")),
    retry: false,
  });
  const {
    value: edit,
    setValue: setEdit,
    isOpen: editOpen,
    revision: editRevision,
  } = useOverlayPayload<ConfigEdit>();
  const { save, remove, test } = useModelServiceMutations(
    section,
    edit,
    () => setEdit(null),
    () => state.setRemoving(null),
  );
  const canReorder = section === "catalog" && can("model-services:catalog.save");
  const visibleCatalog =
    query.data?.catalog.filter(
      (model) => state.catalogCategory === "all" || model.category === state.catalogCategory,
    ) ?? [];
  const reorder = useCatalogReorder(visibleCatalog, canReorder);
  if (query.isPending) return <PageLoading label="正在读取模型配置" inline />;
  if (!query.data) return <Button onPress={() => void query.refetch()}>重新读取</Button>;

  return (
    <Disclosure
      className={`system-page system-filter-disclosure ${state.expanded ? "" : "is-filter-collapsed"}`}
      isExpanded={state.expanded}
      onExpandedChange={state.setExpanded}
    >
      <ModelServicesContent
        section={section}
        settings={query.data}
        state={state}
        can={can}
        fetching={query.isFetching}
        testPending={test.isPending}
        reorder={reorder}
        onRefetch={() => void query.refetch()}
        onOpenEdit={(value) => {
          save.reset();
          setEdit(value);
        }}
        onTest={(id) => test.mutate(id)}
      />
      {edit && (
        <ConfigEditor
          key={editRevision}
          isOpen={editOpen}
          edit={edit}
          settings={query.data}
          pending={save.isPending}
          onSave={(body) => save.mutate(body)}
          onClose={() => setEdit(null)}
        />
      )}
      <ModelDeleteModal
        label={metadata.label}
        removing={state.removing}
        pending={remove.isPending}
        onClose={() => state.setRemoving(null)}
        onConfirm={(row) => remove.mutate(row)}
      />
    </Disclosure>
  );
}
