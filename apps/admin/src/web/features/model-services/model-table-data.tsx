import { Avatar, Link } from "@heroui/react";
import type { ReactNode } from "react";
import type { Settings } from "./client";
import type { ConfigEdit } from "./config-editor";
import { categoryName, tools } from "./options";
import type { ModelSection } from "./pages";
export type ConfigRow = {
  id: string;
  name: string;
  search: string;
  category?: string;
  cells: ReactNode[];
  edit: ConfigEdit;
  deleteBody?: { tool: string; model: string };
  testId?: string;
};
const status = (enabled: boolean) => (
  <span className={`system-status ${enabled ? "is-enabled" : ""}`}>
    {enabled ? "已启用" : "已禁用"}
  </span>
);
/** 生成各模型配置页的表格列和行。 */
export function modelTableData(
  section: ModelSection,
  s: Settings,
): { columns: string[]; rows: ConfigRow[] } {
  const provider = (id: string) => s.providers.find((p) => p.id === id)?.name ?? "—";
  const model = (code: string) => s.catalog.find((m) => m.code === code);
  if (section === "providers")
    return {
      columns: ["名称", "中转站官网", "API 地址", "API Key", "关联模型", "状态"],
      rows: s.providers.map((p) => {
        const models =
          [
            ...new Set(
              s.catalog
                .filter((m) => s.channels.some((c) => c.provider_id === p.id && c.model === m.code))
                .map((m) => m.name),
            ),
          ].join("、") || "—";
        return {
          id: p.id,
          name: p.name,
          search: `${p.name} ${p.origin} ${p.website_url ?? ""} ${models}`,
          cells: [
            <span key="name" className="access-name">
              {p.name}
            </span>,
            p.website_url ? (
              <Link key="website" href={p.website_url} target="_blank" rel="noopener noreferrer">
                {p.website_url}
              </Link>
            ) : (
              "—"
            ),
            p.origin,
            p.key_preview ?? (p.key_configured ? "已配置" : "未配置"),
            models,
            status(p.enabled),
          ],
          edit: { kind: section, id: p.id, values: p },
          testId: p.id,
        };
      }),
    };
  if (section === "catalog")
    return {
      columns: ["模型名称", "模型介绍", "能力说明", "分类", "已绑定中转站", "状态"],
      rows: s.catalog.map((m) => ({
        id: m.id,
        name: m.name,
        search: `${m.name} ${s.channels
          .filter((c) => c.model === m.code)
          .map((c) => `${provider(c.provider_id)} ${c.settings.upstreamModel}`)
          .join(" ")}`,
        category: m.category,
        cells: [
          <span key="name" className="model-name-with-logo">
            <Avatar size="sm" className="model-table-logo">
              {m.logo_url && <Avatar.Image src={m.logo_url} alt="" loading="lazy" />}
              <Avatar.Fallback>{m.name.slice(0, 1)}</Avatar.Fallback>
            </Avatar>
            <span className="access-name">{m.name}</span>
          </span>,
          <span key="description" className="model-copy-cell" title={m.description}>
            {m.description || "—"}
          </span>,
          <span key="summary" className="model-copy-cell" title={m.capability_summary}>
            {m.capability_summary || "—"}
          </span>,
          categoryName(m.category),
          [
            ...new Set(
              s.channels.filter((c) => c.model === m.code).map((c) => provider(c.provider_id)),
            ),
          ].join("、") || "未绑定",
          status(m.enabled),
        ],
        edit: { kind: section, id: m.id, values: m },
      })),
    };
  if (section === "channels")
    return {
      columns: ["渠道名称", "分类", "模型", "中转站", "上游模型", "状态"],
      rows: s.channels.map((c) => ({
        id: c.id,
        name: c.name,
        search: `${c.name} ${c.model} ${provider(c.provider_id)} ${c.settings.upstreamModel}`,
        category: model(c.model)?.category ?? "image",
        cells: [
          c.name,
          categoryName(model(c.model)?.category),
          model(c.model)?.name ?? c.model,
          provider(c.provider_id),
          c.settings.upstreamModel,
          status(c.enabled),
        ],
        edit: {
          kind: section,
          id: c.id,
          values: {
            ...c,
            upstreamModel: c.settings.upstreamModel,
            adapter: c.settings.adapter ?? null,
          },
        },
      })),
    };
  return {
    columns: ["功能", "分类", "模型", "默认渠道"],
    rows: s.routes.map((r) => ({
      id: `${r.tool}:${r.model}`,
      name: `${tools.find((t) => t.id === r.tool)?.name ?? r.tool} · ${model(r.model)?.name ?? r.model}`,
      search: `${r.tool} ${r.model} ${model(r.model)?.name ?? ""} ${s.channels.find((c) => c.id === r.channel_id)?.name ?? ""}`,
      category: model(r.model)?.category ?? "image",
      cells: [
        tools.find((t) => t.id === r.tool)?.name ?? r.tool,
        categoryName(model(r.model)?.category),
        model(r.model)?.name ?? r.model,
        s.channels.find((c) => c.id === r.channel_id)?.name ?? "—",
      ],
      edit: { kind: section, values: r },
      deleteBody: { tool: r.tool, model: r.model },
    })),
  };
}
