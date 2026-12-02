import type { Settings } from "./client";
import type { ModelSection } from "./pages";
import type { ProviderModelBinding } from "./provider-model-fields";

export type ConfigEdit = {
  kind: ModelSection;
  id?: string;
  values?: Record<string, unknown>;
};

export type ConfigOption = { id: string; name: string };

/** 从现有渠道中提取模型与中转站的初始绑定关系。 */
export function initialBindings(settings: Settings, code: unknown): ProviderModelBinding[] {
  const channels = settings.channels.filter((channel) => channel.model === code);
  return [...new Set(channels.map((channel) => channel.provider_id))].map((providerId) => ({
    providerId,
    upstreamModel:
      channels.find((channel) => channel.provider_id === providerId)?.settings.upstreamModel ?? "",
  }));
}

/** 根据配置类型组装提交给后端的表单数据。 */
export function buildConfigPayload(
  kind: ModelSection,
  form: FormData,
  state: {
    adapter: string;
    enabled: boolean;
    category: string;
    canBindProvider: boolean;
    providerModels: ProviderModelBinding[];
    logoUrl: string | null;
    model: string;
    providerId: string;
    tool: string;
    channelId: string;
  },
) {
  const value = (name: string) => String(form.get(name) ?? "").trim();
  if (kind === "providers") {
    const apiKey = value("apiKey");
    return {
      name: value("name"),
      origin: value("origin"),
      websiteUrl: value("websiteUrl") || null,
      adapter: state.adapter,
      enabled: state.enabled,
      ...(apiKey ? { apiKey } : {}),
    };
  }
  if (kind === "catalog") {
    return {
      name: value("name"),
      category: state.category,
      ...(state.canBindProvider ? { providerModels: state.providerModels } : {}),
      logoUrl: state.logoUrl,
      description: value("description"),
      capabilitySummary: value("capability_summary"),
      enabled: state.enabled,
    };
  }
  if (kind === "channels") {
    return {
      name: value("name"),
      model: state.model,
      providerId: state.providerId,
      upstreamModel: value("upstreamModel"),
      adapter: state.adapter === "inherit" ? null : state.adapter,
      enabled: state.enabled,
    };
  }
  return { tool: state.tool, model: state.model, channelId: state.channelId };
}
