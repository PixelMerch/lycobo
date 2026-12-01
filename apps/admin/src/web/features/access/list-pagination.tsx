import { Button, ListBox, Select } from "@heroui/react";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { UiIcon } from "../../components/ui-icon";
import { PageJump } from "./page-jump";
import "./pagination.css";
import { pageItems } from "./pagination-window";

export const PAGE_SIZE_OPTIONS = [10, 20, 30, 40, 50] as const;
export const DEFAULT_PAGE_SIZE = 10;

/** 提供管理列表翻页、每页条数及跳转操作。 */
export function ListPagination({
  total,
  page,
  pageSize = DEFAULT_PAGE_SIZE,
  pageSizeOptions = PAGE_SIZE_OPTIONS,
  onChange,
  onPageSizeChange,
}: {
  total: number;
  page: number;
  pageSize?: number;
  pageSizeOptions?: readonly number[];
  onChange: (page: number) => void;
  onPageSizeChange?: (pageSize: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), pages);
  return (
    <nav className="records-pagination" aria-label="列表分页">
      <div className="records-pagination-meta">
        <span>共 {total} 条记录</span>
        {onPageSizeChange && (
          <Select
            aria-label="每页条数"
            className="page-size-select"
            value={String(pageSize)}
            onChange={(value) => {
              if (typeof value === "string") onPageSizeChange(Number(value));
            }}
          >
            <Select.Trigger>
              <Select.Value />
              <Select.Indicator />
            </Select.Trigger>
            <Select.Popover className="page-size-popover">
              <ListBox>
                {pageSizeOptions.map((size) => (
                  <ListBox.Item key={size} id={String(size)} textValue={`${size} 条/页`}>
                    {size} 条/页
                    <ListBox.ItemIndicator />
                  </ListBox.Item>
                ))}
              </ListBox>
            </Select.Popover>
          </Select>
        )}
      </div>
      <div className="records-pagination-controls">
        <div className="records-pagination-pages">
          <Button
            isIconOnly
            size="sm"
            variant="tertiary"
            aria-label="上一页"
            isDisabled={current <= 1}
            onPress={() => onChange(current - 1)}
          >
            <UiIcon icon={IconChevronLeft} size={14} />
          </Button>
          <span className="pagination-compact" aria-hidden="true">
            {current} / {pages}
          </span>
          {pageItems(current, pages).map((item) =>
            typeof item === "string" ? (
              <span className="pagination-gap" key={item} aria-hidden="true">
                …
              </span>
            ) : (
              <Button
                key={item}
                isIconOnly
                size="sm"
                variant="ghost"
                className="page-number"
                aria-label={`第 ${item} 页`}
                aria-current={item === current ? "page" : false}
                onPress={() => onChange(item)}
              >
                {item}
              </Button>
            ),
          )}
          <Button
            isIconOnly
            size="sm"
            variant="tertiary"
            aria-label="下一页"
            isDisabled={current >= pages}
            onPress={() => onChange(current + 1)}
          >
            <UiIcon icon={IconChevronRight} size={14} />
          </Button>
        </div>
        <PageJump current={current} pages={pages} isDisabled={total === 0} onChange={onChange} />
      </div>
    </nav>
  );
}
