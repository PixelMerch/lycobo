import { Button, Drawer, Form } from "@heroui/react";
import { IconX } from "@tabler/icons-react";
import { useState } from "react";
import { UiIcon } from "../../components/ui-icon";
import { usePermission } from "../auth/session";
import type { Settings } from "./client";
import {
  buildConfigPayload,
  CatalogConfigFields,
  ChannelConfigFields,
  type ConfigEdit,
  ConfigStatusField,
  ConfigTextField,
  initialBindings,
  ProviderConfigFields,
  RouteConfigFields,
} from "./config-editor-fields";
import { tools } from "./options";
import type { ModelSection } from "./pages";

export type { ConfigEdit };

const sectionNames: Record<ModelSection, string> = {
  providers: "中转站",
  catalog: "模型",
  channels: "模型渠道",
  routes: "默认渠道",
};

function useConfigEditorState(edit: ConfigEdit, settings: Settings) {
  const values = edit.values ?? {};
  const kind = edit.kind;
  const [logoUrl, setLogoUrl] = useState<string | null>(
    typeof values.logo_url === "string" ? values.logo_url : null,
  );
  const [providerModels, setProviderModels] = useState(() =>
    initialBindings(settings, values.code),
  );
  const [uploading, setUploading] = useState(false);
  const [providerId, setProviderId] = useState(
    String(values.provider_id ?? settings.providers[0]?.id ?? ""),
  );
  const [model, setModel] = useState(String(values.model ?? settings.catalog[0]?.code ?? ""));
  const [tool, setTool] = useState(String(values.tool ?? "create"));
  const [enabled, setEnabled] = useState(values.enabled === true);
  // 统一显示 Images 选项，保留已有记录的 multipart 设置。
  const imagesAdapter = values.adapter === "openai-images" ? "openai-images" : "fluxport-images";
  const [adapter, setAdapter] = useState(
    String(values.adapter ?? (kind === "channels" ? "inherit" : "fluxport-images")),
  );
  const [channelId, setChannelId] = useState(
    String(values.channel_id ?? settings.channels.find((c) => c.model === model)?.id ?? ""),
  );
  const [category, setCategory] = useState(String(values.category ?? "image"));
  return {
    values,
    logoUrl,
    setLogoUrl,
    providerModels,
    setProviderModels,
    uploading,
    setUploading,
    providerId,
    setProviderId,
    model,
    setModel,
    tool,
    setTool,
    enabled,
    setEnabled,
    imagesAdapter,
    adapter,
    setAdapter,
    channelId,
    setChannelId,
    category,
    setCategory,
  };
}

function ConfigSectionFields({
  edit,
  settings,
  state,
  pending,
  saving,
  canBindProvider,
  providerOptions,
  modelOptions,
  channelOptions,
}: {
  edit: ConfigEdit;
  settings: Settings;
  state: ReturnType<typeof useConfigEditorState>;
  pending: boolean;
  saving: boolean;
  canBindProvider: boolean;
  providerOptions: { id: string; name: string }[];
  modelOptions: { id: string; name: string }[];
  channelOptions: { id: string; name: string }[];
}) {
  const kind = edit.kind;
  return (
    <>
      {kind !== "routes" && (
        <ConfigTextField name="name" label="名称" edit={edit} model={state.model} />
      )}
      {kind === "providers" && (
        <ProviderConfigFields
          edit={edit}
          model={state.model}
          imagesAdapter={state.imagesAdapter}
          adapter={state.adapter}
          onAdapterChange={state.setAdapter}
        />
      )}
      {kind === "catalog" && (
        <CatalogConfigFields
          edit={edit}
          model={state.model}
          settings={settings}
          logoUrl={state.logoUrl}
          category={state.category}
          providerModels={state.providerModels}
          pending={pending}
          saving={saving}
          canBindProvider={canBindProvider}
          onLogoChange={state.setLogoUrl}
          onUploadingChange={state.setUploading}
          onCategoryChange={state.setCategory}
          onProviderModelsChange={state.setProviderModels}
        />
      )}
      {kind === "channels" && (
        <ChannelConfigFields
          edit={edit}
          model={state.model}
          modelOptions={modelOptions}
          providerOptions={providerOptions}
          providerId={state.providerId}
          imagesAdapter={state.imagesAdapter}
          adapter={state.adapter}
          onModelChange={state.setModel}
          onProviderChange={state.setProviderId}
          onAdapterChange={state.setAdapter}
        />
      )}
      {kind === "routes" && (
        <RouteConfigFields
          settings={settings}
          tool={state.tool}
          model={state.model}
          channelId={state.channelId}
          modelOptions={modelOptions}
          channelOptions={channelOptions}
          locked={!!state.values.tool}
          onToolChange={state.setTool}
          onModelChange={state.setModel}
          onChannelChange={state.setChannelId}
        />
      )}
      {kind !== "routes" && (
        <ConfigStatusField enabled={state.enabled} saving={saving} onChange={state.setEnabled} />
      )}
    </>
  );
}

/** 编辑模型中转站、目录、渠道或默认路由。 */
export function ConfigEditor({
  isOpen,
  edit,
  settings,
  pending,
  onSave,
  onClose,
}: {
  isOpen: boolean;
  edit: ConfigEdit;
  settings: Settings;
  pending: boolean;
  onSave: (body: unknown) => void;
  onClose: () => void;
}) {
  const kind = edit.kind;
  const canBindProvider = usePermission()("model-services:channel.save");
  const state = useConfigEditorState(edit, settings);
  const saving = pending || state.uploading;
  const providerOptions = settings.providers.map((p) => ({ id: p.id, name: p.name }));
  const routeCategory = tools.find((t) => t.id === state.tool)?.category ?? "image";
  const modelOptions = settings.catalog
    .filter((m) => kind !== "routes" || m.category === routeCategory)
    .map((m) => ({ id: m.code, name: m.name }));
  const channelOptions = settings.channels
    .filter((c) => c.model === state.model)
    .map((c) => ({ id: c.id, name: c.name }));
  const isEditing = Boolean(edit.id || (kind === "routes" && state.values.tool));

  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <Drawer.Backdrop>
        <Drawer.Content placement="right" className="access-drawer model-config-drawer">
          <Drawer.Dialog>
            <Form
              className="access-form"
              onSubmit={(event) => {
                event.preventDefault();
                if (saving) return;
                onSave(
                  buildConfigPayload(kind, new FormData(event.currentTarget), {
                    adapter: state.adapter,
                    enabled: state.enabled,
                    category: state.category,
                    canBindProvider,
                    providerModels: state.providerModels,
                    logoUrl: state.logoUrl,
                    model: state.model,
                    providerId: state.providerId,
                    tool: state.tool,
                    channelId: state.channelId,
                  }),
                );
              }}
            >
              <Drawer.Header className="access-drawer-header">
                <Drawer.Heading>
                  {isEditing ? "编辑" : "新增"}
                  {sectionNames[kind]}
                </Drawer.Heading>
                <Button
                  slot="close"
                  isIconOnly
                  variant="ghost"
                  aria-label="关闭"
                  isDisabled={saving}
                >
                  <UiIcon icon={IconX} size={18} />
                </Button>
              </Drawer.Header>
              <Drawer.Body className="access-drawer-body">
                <ConfigSectionFields
                  edit={edit}
                  settings={settings}
                  state={state}
                  pending={pending}
                  saving={saving}
                  canBindProvider={canBindProvider}
                  providerOptions={providerOptions}
                  modelOptions={modelOptions}
                  channelOptions={channelOptions}
                />
              </Drawer.Body>
              <Drawer.Footer className="access-drawer-footer">
                <Button variant="tertiary" isDisabled={saving} onPress={onClose}>
                  取消
                </Button>
                <Button type="submit" variant="primary" isPending={pending} isDisabled={saving}>
                  保存
                </Button>
              </Drawer.Footer>
            </Form>
          </Drawer.Dialog>
        </Drawer.Content>
      </Drawer.Backdrop>
    </Drawer>
  );
}
