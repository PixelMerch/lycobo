import { Button, Card, Chip, ListBox, Select, Tabs, Tooltip, toast } from "@heroui/react";
import {
  IconArrowDown,
  IconArrowUp,
  IconCalendar,
  IconDownload,
  IconRefresh,
} from "@tabler/icons-react";
import { lazy, Suspense, useState } from "react";
import { UiIcon } from "../../components/ui-icon";
import { usePermission } from "../auth/session";
import { BillingRecords } from "./billing-records";
import {
  type DashboardView,
  demoTasks,
  formatNumber,
  getStatistics,
  periodLabels,
  type StatisticsPeriod,
} from "./demo-data";
import { TaskRecords } from "./task-records";
import { useServiceHealth } from "./use-service-health";
import "./dashboard.css";

const DashboardCharts = lazy(() => import("./dashboard-charts"));

function buildDashboardMetrics(view: DashboardView, records: typeof demoTasks) {
  const completed = records.filter((r) => r.status === "completed").length;
  const credits = records.reduce((sum, r) => sum + r.credits, 0);
  if (view === "overview") {
    return [
      { label: "累计用户", value: 1248, change: "12.8%", down: false },
      { label: "活跃组织", value: 86, change: "3.3%", down: false },
      { label: "生成任务", value: 7284 + records.length, change: "8.6%", down: false },
      { label: "积分消耗", value: 146800 + credits, change: "4.1%", down: false },
    ];
  }
  if (view === "tasks") {
    return [
      { label: "任务总数", value: records.length, change: "8.6%", down: false },
      { label: "已完成", value: completed, change: "6.2%", down: false },
      {
        label: "进行中",
        value: records.filter((r) => r.status === "running").length,
        change: "3.3%",
        down: false,
      },
      {
        label: "失败任务",
        value: records.filter((r) => r.status === "failed").length,
        change: "2.1%",
        down: true,
      },
    ];
  }
  return [
    { label: "积分消耗", value: 146800 + credits, change: "4.1%", down: false },
    { label: "充值积分", value: 228400, change: "12.8%", down: false },
    { label: "退款积分", value: 2480, change: "3.3%", down: true },
    { label: "可用积分", value: 81600 - credits, change: "8.6%", down: false },
  ];
}

function serviceHealthStatus(health: {
  isFetching: boolean;
  isError: boolean;
  isSuccess: boolean;
}) {
  if (health.isFetching) return "检查中";
  if (health.isError) return "连接异常";
  if (health.isSuccess) return "连接正常";
  return "等待检查";
}

function DashboardToolbarActions({
  period,
  canExport,
  fetching,
  onPeriodChange,
  onRefresh,
  onDownload,
}: {
  period: StatisticsPeriod;
  canExport: boolean;
  fetching: boolean;
  onPeriodChange: (period: StatisticsPeriod) => void;
  onRefresh: () => void;
  onDownload: () => void;
}) {
  return (
    <div className="dashboard-toolbar-actions">
      <Tooltip>
        <Button
          isIconOnly
          variant="secondary"
          aria-label="刷新服务状态"
          isDisabled={fetching}
          onPress={onRefresh}
        >
          <UiIcon icon={IconRefresh} />
        </Button>
        <Tooltip.Content>刷新服务状态</Tooltip.Content>
      </Tooltip>
      <Select
        aria-label="统计范围"
        value={period}
        onChange={(v) => {
          if (v === "month" || v === "week" || v === "recent") onPeriodChange(v);
        }}
        className="period-select"
      >
        <Select.Trigger>
          <UiIcon icon={IconCalendar} />
          <Select.Value />
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox>
            {Object.entries(periodLabels).map(([id, label]) => (
              <ListBox.Item id={id} key={id} textValue={label}>
                {label}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ))}
          </ListBox>
        </Select.Popover>
      </Select>
      <Button
        variant="primary"
        className="export-button"
        isDisabled={!canExport}
        onPress={onDownload}
      >
        <UiIcon icon={IconDownload} size={14} />
        导出
      </Button>
    </div>
  );
}

/** 组合演示运营概览和实时后台服务状态。 */
export function Dashboard() {
  const [records, setRecords] = useState(() => demoTasks.map((r) => ({ ...r })));
  const [view, setView] = useState<DashboardView>("overview");
  const [period, setPeriod] = useState<StatisticsPeriod>("month");
  const can = usePermission();
  const setNotice = (message: string) => {
    toast(message);
  };
  const health = useServiceHealth();
  const metrics = buildDashboardMetrics(view, records);
  function download() {
    const rows = getStatistics(period, records);
    const csv =
      "\uFEFF日期,生成任务,消耗积分,活跃用户,新增用户\r\n" +
      rows.map((r) => [r.day, r.tasks, r.credits, r.active, r.users].join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `lycobo-演示统计-${period}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice("已导出演示统计数据");
  }
  return (
    <>
      <div className="page-heading">
        <div>
          <h1>管理工作台</h1>
          <p>查看服务概览、创作任务与积分流水。</p>
        </div>
      </div>
      <div className="demo-context">
        <Chip size="sm" variant="soft">
          演示数据
        </Chip>
        <span>可搜索、筛选和编辑，修改仅保留在当前页面。</span>
      </div>
      <Tabs
        selectedKey={view}
        onSelectionChange={(key) => {
          if (key === "overview" || key === "tasks" || key === "billing") setView(key);
        }}
        className="dashboard-tabs"
        id="overview"
      >
        <div className="dashboard-toolbar">
          <Tabs.ListContainer>
            <Tabs.List aria-label="管理首页视图">
              <Tabs.Tab id="overview">
                总览
                <Tabs.Indicator />
              </Tabs.Tab>
              <Tabs.Tab id="tasks">
                任务
                <Tabs.Indicator />
              </Tabs.Tab>
              <Tabs.Tab id="billing">
                账务
                <Tabs.Indicator />
              </Tabs.Tab>
            </Tabs.List>
          </Tabs.ListContainer>
          <DashboardToolbarActions
            period={period}
            canExport={can("overview:export")}
            fetching={health.isFetching}
            onPeriodChange={setPeriod}
            onRefresh={() => {
              void health.refetch();
              setNotice("统计图使用演示数据，已刷新服务连接状态");
            }}
            onDownload={download}
          />
        </div>
        {(["overview", "tasks", "billing"] as const).map((key) => (
          <Tabs.Panel key={key} id={key}>
            <section className="metrics-grid demo-metrics" aria-label="演示统计概览">
              {metrics.map((metric) => (
                <Card key={metric.label} className="dashboard-card demo-metric">
                  <Card.Header>{metric.label}</Card.Header>
                  <Card.Content>
                    <strong>{formatNumber(metric.value)}</strong>
                    <Chip variant="soft" size="sm" color={metric.down ? "danger" : "success"}>
                      <UiIcon icon={metric.down ? IconArrowDown : IconArrowUp} size={14} />
                      <Chip.Label>{metric.change}</Chip.Label>
                    </Chip>
                  </Card.Content>
                </Card>
              ))}
            </section>
            <Suspense
              fallback={
                <div className="charts-loading" role="status">
                  正在加载统计图表…
                </div>
              }
            >
              <DashboardCharts view={view} period={period} records={records} />
            </Suspense>
          </Tabs.Panel>
        ))}
      </Tabs>
      <div hidden={view === "billing"}>
        <TaskRecords records={records} onChange={setRecords} onNotice={setNotice} />
      </div>
      <div hidden={view !== "billing"}>
        <BillingRecords tasks={records} />
      </div>
      <footer className="demo-footer" id="service-status">
        <span>lycobo 管理后台 · 演示工作空间</span>
        <span role="status">管理服务：{serviceHealthStatus(health)}</span>
      </footer>
    </>
  );
}
