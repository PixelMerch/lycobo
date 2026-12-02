import { Button, Chip, Input, Label, Modal, Table, TextField } from "@heroui/react";
import { IconEye } from "@tabler/icons-react";
import { useState } from "react";
import { UiIcon } from "../../components/ui-icon";
import { DEFAULT_PAGE_SIZE, ListPagination } from "../access/list-pagination";
import type { DemoTask } from "./demo-data";

type LedgerRecord = {
  id: string;
  organization: string;
  type: string;
  amount: number;
  time: string;
  task: string;
};
/** 展示演示账务记录及筛选条件。 */
export function BillingRecords({ tasks }: { tasks: DemoTask[] }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [detail, setDetail] = useState<LedgerRecord | null>(null);
  const records: LedgerRecord[] = [
    {
      id: "BILL-DEMO-001",
      organization: "青禾家纺",
      type: "充值",
      amount: 5000,
      time: "2026-10-26 15:00",
      task: "演示充值订单",
    },
    {
      id: "BILL-DEMO-002",
      organization: "云栖织物",
      type: "退款",
      amount: 40,
      time: "2026-10-26 14:40",
      task: "演示任务退款",
    },
    ...tasks.map((task) => ({
      id: `BILL-${task.id}`,
      organization: task.organization,
      type: "消耗",
      amount: -task.credits,
      time: task.createdAt,
      task: task.title,
    })),
  ];
  const filtered = records.filter((record) =>
    `${record.id} ${record.organization} ${record.type} ${record.task}`
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pages);
  return (
    <section className="demo-records" aria-label="积分流水">
      <div className="records-heading">
        <div>
          <h2>积分流水</h2>
          <Chip size="sm" variant="soft">
            {records.length}
          </Chip>
        </div>
      </div>
      <div className="records-toolbar list-search">
        <div className="list-search-fields">
          <span className="selection-count">充值、消耗与退款明细</span>
          <div className="list-search-field">
            <span className="list-search-label">搜索</span>
            <TextField
              className="management-search"
              value={query}
              onChange={(value) => {
                setQuery(value);
                setPage(1);
              }}
            >
              <Label className="sr-only">搜索流水</Label>
              <Input placeholder="搜索组织、类型或订单…" />
            </TextField>
          </div>
        </div>
        <div className="list-search-actions">
          <Button
            size="sm"
            variant="tertiary"
            onPress={() => {
              setQuery("");
              setPage(1);
            }}
          >
            重置
          </Button>
        </div>
      </div>
      <Table className="demo-table">
        <Table.ScrollContainer>
          <Table.Content aria-label="积分流水列表">
            <Table.Header>
              <Table.Column isRowHeader>流水编号 / 摘要</Table.Column>
              <Table.Column>所属组织</Table.Column>
              <Table.Column>类型</Table.Column>
              <Table.Column>变动积分</Table.Column>
              <Table.Column>时间</Table.Column>
              <Table.Column>操作</Table.Column>
            </Table.Header>
            <Table.Body
              items={filtered.slice((current - 1) * pageSize, current * pageSize)}
              renderEmptyState={() => <p className="records-empty">没有匹配的流水</p>}
            >
              {(record) => (
                <Table.Row id={record.id} textValue={record.task}>
                  <Table.Cell>
                    <div className="task-name">
                      <strong>{record.task}</strong>
                      <span>{record.id}</span>
                    </div>
                  </Table.Cell>
                  <Table.Cell>{record.organization}</Table.Cell>
                  <Table.Cell>
                    <Chip
                      size="sm"
                      variant="soft"
                      color={record.type === "消耗" ? "default" : "success"}
                    >
                      {record.type}
                    </Chip>
                  </Table.Cell>
                  <Table.Cell>
                    {record.amount > 0 ? "+" : ""}
                    {record.amount.toLocaleString("zh-CN")}
                  </Table.Cell>
                  <Table.Cell>{record.time}</Table.Cell>
                  <Table.Cell>
                    <Button
                      size="sm"
                      isIconOnly
                      variant="tertiary"
                      aria-label={`查看流水${record.id}`}
                      onPress={() => setDetail(record)}
                    >
                      <UiIcon icon={IconEye} size={14} />
                    </Button>
                  </Table.Cell>
                </Table.Row>
              )}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
      <ListPagination
        total={filtered.length}
        page={current}
        pageSize={pageSize}
        onChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
      />
      <Modal.Backdrop
        isOpen={detail !== null}
        onOpenChange={(open) => {
          if (!open) setDetail(null);
        }}
      >
        <Modal.Container size="md">
          <Modal.Dialog>
            <Modal.Header>
              <Modal.Heading>流水详情</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <dl className="detail-grid">
                <dt>流水编号</dt>
                <dd>{detail?.id}</dd>
                <dt>摘要</dt>
                <dd>{detail?.task}</dd>
                <dt>组织</dt>
                <dd>{detail?.organization}</dd>
                <dt>类型</dt>
                <dd>{detail?.type}</dd>
                <dt>变动积分</dt>
                <dd>{detail?.amount.toLocaleString("zh-CN")}</dd>
                <dt>时间</dt>
                <dd>{detail?.time}</dd>
              </dl>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onPress={() => setDetail(null)}>
                关闭详情
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </section>
  );
}
