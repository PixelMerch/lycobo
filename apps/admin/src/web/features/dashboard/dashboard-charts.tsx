import { Card } from "@heroui/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  type TooltipContentProps,
  XAxis,
  YAxis,
} from "recharts";
import {
  type DashboardView,
  type DemoTask,
  formatNumber,
  getStatistics,
  type StatisticsPeriod,
} from "./demo-data";

function ChartTooltip({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <strong>{String(label)}</strong>
      {payload.map((item) => (
        <p key={String(item.dataKey)}>
          {item.name}
          <b>{formatNumber(Number(item.value))}</b>
        </p>
      ))}
    </div>
  );
}
/** 渲染演示运营图表。 */
export default function DashboardCharts({
  view,
  period,
  records,
}: {
  view: DashboardView;
  period: StatisticsPeriod;
  records: DemoTask[];
}) {
  const data = getStatistics(period, records);
  const billing = view === "billing";
  const taskView = view === "tasks";
  const leftKey = billing ? "credits" : "tasks";
  const total = data.reduce((sum, item) => sum + item[leftKey], 0);
  const rightKey = taskView ? "completed" : "active";
  const secondKey = taskView ? "failed" : "users";
  return (
    <div className="dashboard-middle demo-charts">
      <Card className="dashboard-card statistics-card">
        <Card.Header className="card-heading">
          <h2>{billing ? "积分消耗趋势" : "创作任务表现"}</h2>
          <span className="chart-period">
            {data[0]?.day} — {data.at(-1)?.day}
          </span>
        </Card.Header>
        <Card.Content>
          <div className="chart-summaries">
            <div>
              <strong>
                {formatNumber(total)}
                <span className="positive-change">↑ 12.8%</span>
              </strong>
              <span>{billing ? "期间消耗积分" : "期间生成任务"}</span>
            </div>
            <div>
              <strong>
                {formatNumber(Math.round(total / data.length))}
                <span className="positive-change">↑ 5.2%</span>
              </strong>
              <span>{billing ? "日均积分" : "日均任务"}</span>
            </div>
            <div>
              <strong>{records.filter((r) => r.status === "completed").length}</strong>
              <span>列表已完成</span>
            </div>
          </div>
          <div
            className="chart-canvas"
            role="img"
            aria-label={`${billing ? "积分" : "任务"}柱状统计图，演示数据`}
          >
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={data}
                margin={{ top: 12, right: 4, bottom: 0, left: -16 }}
                accessibilityLayer
              >
                <CartesianGrid vertical={false} stroke="var(--admin-chart-grid)" />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                  dy={8}
                  minTickGap={10}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                />
                <Tooltip content={ChartTooltip} cursor={{ fill: "var(--admin-hover)" }} />
                <Bar
                  dataKey={leftKey}
                  name={billing ? "消耗积分" : "生成任务"}
                  fill="var(--accent)"
                  radius={[8, 8, 8, 8]}
                  maxBarSize={24}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card.Content>
      </Card>
      <Card className="dashboard-card statistics-card">
        <Card.Header className="card-heading">
          <h2>{taskView ? "任务处理趋势" : "用户活跃趋势"}</h2>
          <div className="chart-legends">
            <span>
              <i />
              {taskView ? "已完成" : "活跃用户"}
            </span>
            <span>
              <i />
              {taskView ? "失败" : "新增用户"}
            </span>
          </div>
        </Card.Header>
        <Card.Content>
          <div className="chart-total">
            <strong>{formatNumber(data.reduce((sum, item) => sum + item[rightKey], 0))}</strong>
            <span>{taskView ? "成功完成任务" : "用户访问次数"}</span>
          </div>
          <div className="chart-canvas" role="img" aria-label="双折线趋势统计图，演示数据">
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <LineChart
                data={data}
                margin={{ top: 12, right: 10, bottom: 0, left: -16 }}
                accessibilityLayer
              >
                <CartesianGrid vertical={false} stroke="var(--admin-chart-grid)" />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                  dy={8}
                  minTickGap={10}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "var(--muted)", fontSize: 11 }}
                />
                <Tooltip content={ChartTooltip} />
                <Line
                  type="linear"
                  dataKey={rightKey}
                  name={taskView ? "已完成" : "活跃用户"}
                  stroke="var(--accent)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="linear"
                  dataKey={secondKey}
                  name={taskView ? "失败" : "新增用户"}
                  stroke="var(--admin-chart-secondary)"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card.Content>
      </Card>
    </div>
  );
}
