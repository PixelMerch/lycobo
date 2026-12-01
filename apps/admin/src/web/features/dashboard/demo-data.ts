export type TaskStatus = "completed" | "running" | "queued" | "failed";
export type TaskKind = "商品主图" | "场景生图" | "图片编辑";
export interface DemoTask {
  id: string;
  title: string;
  organization: string;
  kind: TaskKind;
  status: TaskStatus;
  credits: number;
  createdAt: string;
}
export const statusLabels: Record<TaskStatus, string> = {
  completed: "已完成",
  running: "进行中",
  queued: "排队中",
  failed: "失败",
};
export const statusColors = {
  completed: "success",
  running: "accent",
  queued: "warning",
  failed: "danger",
} as const;
export const demoTasks: DemoTask[] = [
  {
    id: "DEMO-1026-001",
    title: "秋冬床品主图",
    organization: "青禾家纺",
    kind: "商品主图",
    status: "completed",
    credits: 80,
    createdAt: "2026-10-26 14:32",
  },
  {
    id: "DEMO-1026-002",
    title: "法式卧室场景",
    organization: "云栖织物",
    kind: "场景生图",
    status: "running",
    credits: 40,
    createdAt: "2026-10-26 14:28",
  },
  {
    id: "DEMO-1026-003",
    title: "四件套花型替换",
    organization: "木棉生活",
    kind: "图片编辑",
    status: "queued",
    credits: 20,
    createdAt: "2026-10-26 14:20",
  },
  {
    id: "DEMO-1026-004",
    title: "纯棉被套细节图",
    organization: "青禾家纺",
    kind: "商品主图",
    status: "completed",
    credits: 60,
    createdAt: "2026-10-26 14:12",
  },
  {
    id: "DEMO-1026-005",
    title: "奶油风卧室组合",
    organization: "眠语家居",
    kind: "场景生图",
    status: "failed",
    credits: 0,
    createdAt: "2026-10-26 14:05",
  },
  {
    id: "DEMO-1026-006",
    title: "枕套颜色调整",
    organization: "云栖织物",
    kind: "图片编辑",
    status: "completed",
    credits: 20,
    createdAt: "2026-10-26 13:56",
  },
  {
    id: "DEMO-1026-007",
    title: "冬季新品展示图",
    organization: "木棉生活",
    kind: "商品主图",
    status: "completed",
    credits: 80,
    createdAt: "2026-10-26 13:42",
  },
  {
    id: "DEMO-1026-008",
    title: "北欧客房场景",
    organization: "眠语家居",
    kind: "场景生图",
    status: "running",
    credits: 40,
    createdAt: "2026-10-26 13:30",
  },
  {
    id: "DEMO-1026-009",
    title: "夏被背景清理",
    organization: "青禾家纺",
    kind: "图片编辑",
    status: "completed",
    credits: 20,
    createdAt: "2026-10-26 13:18",
  },
  {
    id: "DEMO-1026-010",
    title: "亚麻床单陈列",
    organization: "云栖织物",
    kind: "商品主图",
    status: "queued",
    credits: 60,
    createdAt: "2026-10-26 13:10",
  },
  {
    id: "DEMO-1026-011",
    title: "亲子房场景设计",
    organization: "眠语家居",
    kind: "场景生图",
    status: "completed",
    credits: 40,
    createdAt: "2026-10-26 12:58",
  },
  {
    id: "DEMO-1026-012",
    title: "床品包装图修饰",
    organization: "木棉生活",
    kind: "图片编辑",
    status: "completed",
    credits: 20,
    createdAt: "2026-10-26 12:40",
  },
];
export const dailyStatistics = [28, 52, 34, 16, 43, 23, 25, 29, 11, 43, 37, 30].map(
  (tasks, index) => ({
    day: `${index + 15}日`,
    tasks,
    active: [80, 220, 130, 190, 210, 100, 270, 270, 300, 240, 340, 200][index] ?? 0,
    users: [40, 140, 170, 190, 120, 140, 180, 150, 80, 180, 270, 130][index] ?? 0,
  }),
);
export type DashboardView = "overview" | "tasks" | "billing";
export type StatisticsPeriod = "month" | "week" | "recent";
export const periodLabels: Record<StatisticsPeriod, string> = {
  month: "本月",
  week: "近 7 天",
  recent: "近 3 天",
};
/** 汇总仪表盘演示记录。 */
export function getStatistics(period: StatisticsPeriod, records: DemoTask[]) {
  const points = dailyStatistics.map((point, index) => ({
    ...point,
    tasks:
      point.tasks + (index === dailyStatistics.length - 1 ? records.length - demoTasks.length : 0),
    credits:
      point.tasks * 20 +
      (index === dailyStatistics.length - 1
        ? records.reduce((sum, r) => sum + r.credits, 0) -
          demoTasks.reduce((sum, r) => sum + r.credits, 0)
        : 0),
    completed: Math.round(point.tasks * 0.92),
    failed: Math.max(1, Math.round(point.tasks * 0.08)),
  }));
  return period === "month" ? points : points.slice(period === "week" ? -7 : -3);
}
/** 以运营页面的数字格式展示统计值。 */
export const formatNumber = (value: number) => new Intl.NumberFormat("zh-CN").format(value);
