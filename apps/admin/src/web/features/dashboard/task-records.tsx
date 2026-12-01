import {
  Button,
  Chip,
  Input,
  Label,
  ListBox,
  Modal,
  Select,
  type SortDescriptor,
  TextField,
} from "@heroui/react";
import { IconPlus, IconSearch, IconX } from "@tabler/icons-react";
import { useState } from "react";
import { UiIcon } from "../../components/ui-icon";
import { DEFAULT_PAGE_SIZE, ListPagination } from "../access/list-pagination";
import { type DemoTask, statusLabels } from "./demo-data";
import { TaskEditor, type TaskInput } from "./task-editor";
import { TaskRecordsTable } from "./task-records-table";

function taskSortKey(column: SortDescriptor["column"]): "credits" | "title" | "createdAt" {
  if (column === "credits" || column === "title") return column;
  return "createdAt";
}

function filterAndSortTasks(
  records: DemoTask[],
  status: string,
  query: string,
  sort: SortDescriptor,
) {
  const keyword = query.toLowerCase().trim();
  const key = taskSortKey(sort.column);
  return records
    .filter(
      (r) =>
        (status === "all" || r.status === status) &&
        `${r.title} ${r.organization} ${r.id}`.toLowerCase().includes(keyword),
    )
    .sort((a, b) => {
      const left = a[key];
      const right = b[key];
      const result =
        typeof left === "number" && typeof right === "number"
          ? left - right
          : String(left).localeCompare(String(right), "zh-CN");
      return sort.direction === "descending" ? -result : result;
    });
}

function formatDemoTimestamp() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());
}

function TaskRecordsToolbar({
  status,
  query,
  selectedCount,
  onStatusChange,
  onQueryChange,
  onClearQuery,
  onDeleteSelected,
  onClearSelection,
  onReset,
}: {
  status: string;
  query: string;
  selectedCount: number;
  onStatusChange: (status: string) => void;
  onQueryChange: (query: string) => void;
  onClearQuery: () => void;
  onDeleteSelected: () => void;
  onClearSelection: () => void;
  onReset: () => void;
}) {
  return (
    <div className="records-toolbar list-search">
      <div className="list-search-fields">
        <div className="list-search-field">
          <span className="list-search-label">状态</span>
          <Select
            aria-label="任务状态筛选"
            value={status}
            onChange={(v) => {
              if (typeof v === "string") onStatusChange(v);
            }}
            className="status-filter"
          >
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover>
              <ListBox>
                <ListBox.Item id="all" textValue="全部状态">
                  全部状态
                  <ListBox.ItemIndicator />
                </ListBox.Item>
                {Object.entries(statusLabels).map(([id, label]) => (
                  <ListBox.Item id={id} key={id} textValue={label}>
                    {label}
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
        </div>
        <div className="list-search-field">
          <span className="list-search-label">搜索</span>
          <TextField value={query} onChange={onQueryChange} className="record-search">
            <Label className="sr-only">搜索任务</Label>
            <div>
              <UiIcon icon={IconSearch} size={18} />
              <Input placeholder="搜索任务、组织或编号…" />
              {query && (
                <Button
                  size="sm"
                  variant="ghost"
                  isIconOnly
                  aria-label="清除搜索"
                  onPress={onClearQuery}
                >
                  <UiIcon icon={IconX} size={14} />
                </Button>
              )}
            </div>
          </TextField>
        </div>
      </div>
      <div className="list-search-actions">
        {selectedCount > 0 ? (
          <>
            <span className="selection-count">已选 {selectedCount} 项</span>
            <Button size="sm" variant="danger-soft" onPress={onDeleteSelected}>
              删除所选
            </Button>
            <Button size="sm" variant="tertiary" onPress={onClearSelection}>
              取消选择
            </Button>
          </>
        ) : (
          <Button size="sm" variant="tertiary" onPress={onReset}>
            重置
          </Button>
        )}
      </div>
    </div>
  );
}

/** 展示和筛选演示任务记录。 */
export function TaskRecords({
  records,
  onChange,
  onNotice,
}: {
  records: DemoTask[];
  onChange: (records: DemoTask[]) => void;
  onNotice: (message: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [sort, setSort] = useState<SortDescriptor>({
    column: "createdAt",
    direction: "descending",
  });
  const [editor, setEditor] = useState<{ task: DemoTask | null } | null>(null);
  const [deleting, setDeleting] = useState<string[] | null>(null);
  const filtered = filterAndSortTasks(records, status, query, sort);
  const activePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const visible = filtered.slice((activePage - 1) * pageSize, activePage * pageSize);
  const resetFilters = () => {
    setQuery("");
    setStatus("all");
    setPage(1);
    setSelected(new Set());
  };
  function save(input: TaskInput) {
    if (editor?.task) {
      onChange(records.map((r) => (r.id === editor.task?.id ? { ...r, ...input } : r)));
      onNotice("演示记录已更新");
    } else {
      onChange([
        {
          ...input,
          id: `DEMO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
          createdAt: formatDemoTimestamp(),
        },
        ...records,
      ]);
      resetFilters();
      onNotice("已新增一条演示记录");
    }
    setEditor(null);
  }
  return (
    <section className="demo-records" id="task-records" aria-labelledby="task-records-title">
      <div className="records-heading">
        <div>
          <h2 id="task-records-title">创作任务</h2>
          <Chip size="sm" variant="soft">
            {records.length}
          </Chip>
        </div>
        <Button size="sm" variant="primary" onPress={() => setEditor({ task: null })}>
          <UiIcon icon={IconPlus} size={14} />
          新增记录
        </Button>
      </div>
      <TaskRecordsToolbar
        status={status}
        query={query}
        selectedCount={selected.size}
        onStatusChange={(next) => {
          setStatus(next);
          setPage(1);
          setSelected(new Set());
        }}
        onQueryChange={(next) => {
          setQuery(next);
          setPage(1);
          setSelected(new Set());
        }}
        onClearQuery={() => {
          setQuery("");
          setPage(1);
          setSelected(new Set());
        }}
        onDeleteSelected={() => setDeleting([...selected])}
        onClearSelection={() => setSelected(new Set())}
        onReset={resetFilters}
      />
      <TaskRecordsTable
        visible={visible}
        selected={selected}
        sort={sort}
        onSelectionChange={(keys) =>
          setSelected(new Set(keys === "all" ? visible.map((r) => r.id) : [...keys].map(String)))
        }
        onSortChange={(next) => {
          setSort(next);
          setPage(1);
        }}
        onClearFilters={resetFilters}
        onEdit={(task) => setEditor({ task })}
        onDelete={(id) => setDeleting([id])}
      />
      <ListPagination
        total={filtered.length}
        page={activePage}
        pageSize={pageSize}
        onChange={(next) => {
          setPage(next);
          setSelected(new Set());
        }}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
          setSelected(new Set());
        }}
      />
      {editor && <TaskEditor task={editor.task} onSave={save} onClose={() => setEditor(null)} />}
      <Modal.Backdrop
        isOpen={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
      >
        <Modal.Container size="sm">
          <Modal.Dialog>
            <Modal.Header>
              <Modal.Heading>删除演示记录</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              确认删除选中的 {deleting?.length ?? 0} 条演示记录？此操作不会影响真实业务数据。
            </Modal.Body>
            <Modal.Footer>
              <Button variant="tertiary" onPress={() => setDeleting(null)}>
                取消
              </Button>
              <Button
                variant="danger"
                onPress={() => {
                  onChange(records.filter((r) => !deleting?.includes(r.id)));
                  setDeleting(null);
                  setSelected(new Set());
                  onNotice("所选演示记录已删除");
                }}
              >
                确认删除
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </section>
  );
}
