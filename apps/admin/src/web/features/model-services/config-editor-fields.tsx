import { FieldError, Input, Label, ListBox, Select, Switch, TextField } from "@heroui/react";
import { IconCheck, IconPower } from "@tabler/icons-react";
import { UiIcon } from "../../components/ui-icon";
import type { Settings } from "./client";
import {
  buildConfigPayload,
  type ConfigEdit,
  type ConfigOption,
  initialBindings,
} from "./config-editor-payload";
import { ModelLogoField } from "./model-logo-field";
import { categories, tools } from "./options";
import { type ProviderModelBinding, ProviderModelFields } from "./provider-model-fields";

export { buildConfigPayload, type ConfigEdit, type ConfigOption, initialBindings };

function fieldDefaultValue(
  name: string,
  type: "text" | "password" | "url",
  edit: ConfigEdit,
  model: string,
) {
  const values = edit.values ?? {};
  if (type === "password") return "";
  if (name === "websiteUrl") return String(values.website_url ?? "");
  if (name === "upstreamModel" && edit.kind === "channels" && (!edit.id || values.model !== model))
    return "";
  return String(values[name] ?? "");
}

function fieldMaxLength(name: string, type: "text" | "password" | "url") {
  if (type === "password") return 2048;
  if (name === "description" || name === "capability_summary") return 160;
  return 300;
}

/** 渲染模型配置抽屉中的文本输入框。 */
export function ConfigTextField({
  name,
  label,
  edit,
  model,
  type = "text",
  required = true,
}: {
  name: string;
  label: string;
  edit: ConfigEdit;
  model: string;
  type?: "text" | "password" | "url";
  required?: boolean;
}) {
  return (
    <TextField
      name={name}
      type={type}
      isRequired={required}
      key={name === "upstreamModel" && edit.kind === "channels" ? model : name}
      defaultValue={fieldDefaultValue(name, type, edit, model)}
      className="access-field"
    >
      <Label>{label}</Label>
      <div className="access-field-body">
        <Input
          placeholder={type === "password" && edit.id ? "留空则保持不变" : "请输入"}
          maxLength={fieldMaxLength(name, type)}
        />
        <FieldError />
      </div>
    </TextField>
  );
}

/** 渲染模型配置抽屉中的下拉选择字段。 */
export function ConfigSelectField({
  name,
  label,
  options,
  value,
  onChange,
  disabled = false,
}: {
  name: string;
  label: string;
  options: ConfigOption[];
  value: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
}) {
  return (
    <Select
      name={name}
      placeholder={`请选择${label}`}
      className="access-field"
      isRequired
      value={value}
      isDisabled={disabled}
      onChange={(v) => {
        if (typeof v === "string") onChange?.(v);
      }}
    >
      <Label>{label}</Label>
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {options.map((o) => (
            <ListBox.Item key={o.id} id={o.id} textValue={o.name}>
              {o.name}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}

/** 渲染模型配置启用状态开关字段。 */
export function ConfigStatusField({
  enabled,
  saving,
  onChange,
}: {
  enabled: boolean;
  saving: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="access-field">
      <span className="label">状态</span>
      <div className="access-field-body">
        <Switch
          size="md"
          aria-label="状态"
          isSelected={enabled}
          onChange={onChange}
          isDisabled={saving}
        >
          <Switch.Content>
            <Switch.Control>
              <Switch.Thumb>
                <Switch.Icon>
                  <UiIcon icon={enabled ? IconCheck : IconPower} size={14} />
                </Switch.Icon>
              </Switch.Thumb>
            </Switch.Control>
            {enabled ? "已启用" : "已禁用"}
          </Switch.Content>
        </Switch>
      </div>
    </div>
  );
}

/** 渲染中转站配置专属表单字段。 */
export function ProviderConfigFields({
  edit,
  model,
  imagesAdapter,
  adapter,
  onAdapterChange,
}: {
  edit: ConfigEdit;
  model: string;
  imagesAdapter: string;
  adapter: string;
  onAdapterChange: (value: string) => void;
}) {
  return (
    <>
      <ConfigTextField
        name="websiteUrl"
        label="中转站官网"
        type="url"
        required={false}
        edit={edit}
        model={model}
      />
      <ConfigTextField name="origin" label="API 地址" type="url" edit={edit} model={model} />
      <ConfigTextField
        name="apiKey"
        label="API Key"
        type="password"
        required={!edit.id}
        edit={edit}
        model={model}
      />
      <ConfigSelectField
        name="adapter"
        label="接口协议"
        options={[
          { id: imagesAdapter, name: "OpenAI 兼容" },
          { id: "gemini-native", name: "Gemini 原生图片" },
        ]}
        value={adapter}
        onChange={onAdapterChange}
      />
    </>
  );
}

/** 渲染模型目录配置专属表单字段。 */
export function CatalogConfigFields({
  edit,
  model,
  settings,
  logoUrl,
  category,
  providerModels,
  pending,
  saving,
  canBindProvider,
  onLogoChange,
  onUploadingChange,
  onCategoryChange,
  onProviderModelsChange,
}: {
  edit: ConfigEdit;
  model: string;
  settings: Settings;
  logoUrl: string | null;
  category: string;
  providerModels: ProviderModelBinding[];
  pending: boolean;
  saving: boolean;
  canBindProvider: boolean;
  onLogoChange: (value: string | null) => void;
  onUploadingChange: (busy: boolean) => void;
  onCategoryChange: (value: string) => void;
  onProviderModelsChange: (value: ProviderModelBinding[]) => void;
}) {
  return (
    <>
      <ConfigTextField
        name="description"
        label="模型介绍"
        required={false}
        edit={edit}
        model={model}
      />
      <ConfigTextField
        name="capability_summary"
        label="能力说明"
        required={false}
        edit={edit}
        model={model}
      />
      <ModelLogoField
        value={logoUrl}
        onChange={onLogoChange}
        disabled={pending}
        onBusyChange={onUploadingChange}
      />
      <ConfigSelectField
        name="category"
        label="分类"
        options={[...categories]}
        value={category}
        onChange={onCategoryChange}
      />
      <ProviderModelFields
        providers={settings.providers}
        value={providerModels}
        onChange={onProviderModelsChange}
        disabled={saving || !canBindProvider}
      />
    </>
  );
}

/** 渲染模型渠道配置专属表单字段。 */
export function ChannelConfigFields({
  edit,
  model,
  modelOptions,
  providerOptions,
  providerId,
  imagesAdapter,
  adapter,
  onModelChange,
  onProviderChange,
  onAdapterChange,
}: {
  edit: ConfigEdit;
  model: string;
  modelOptions: ConfigOption[];
  providerOptions: ConfigOption[];
  providerId: string;
  imagesAdapter: string;
  adapter: string;
  onModelChange: (value: string) => void;
  onProviderChange: (value: string) => void;
  onAdapterChange: (value: string) => void;
}) {
  return (
    <>
      <ConfigSelectField
        name="model"
        label="模型"
        options={modelOptions}
        value={model}
        onChange={onModelChange}
      />
      <ConfigSelectField
        name="providerId"
        label="中转站"
        options={providerOptions}
        value={providerId}
        onChange={onProviderChange}
      />
      <ConfigTextField name="upstreamModel" label="调用模型" edit={edit} model={model} />
      <ConfigSelectField
        name="adapter"
        label="接口协议"
        options={[
          { id: "inherit", name: "沿用中转站协议" },
          { id: imagesAdapter, name: "OpenAI 兼容" },
          { id: "gemini-native", name: "Gemini 原生图片" },
        ]}
        value={adapter}
        onChange={onAdapterChange}
      />
    </>
  );
}

/** 渲染默认渠道路由配置表单字段。 */
export function RouteConfigFields({
  settings,
  tool,
  model,
  channelId,
  modelOptions,
  channelOptions,
  locked,
  onToolChange,
  onModelChange,
  onChannelChange,
}: {
  settings: Settings;
  tool: string;
  model: string;
  channelId: string;
  modelOptions: ConfigOption[];
  channelOptions: ConfigOption[];
  locked: boolean;
  onToolChange: (value: string) => void;
  onModelChange: (value: string) => void;
  onChannelChange: (value: string) => void;
}) {
  return (
    <>
      <ConfigSelectField
        name="tool"
        label="功能"
        options={tools.map((t) => ({ id: t.id, name: t.name }))}
        value={tool}
        disabled={locked}
        onChange={(value) => {
          onToolChange(value);
          const first = settings.catalog.find(
            (m) => m.category === tools.find((t) => t.id === value)?.category,
          );
          onModelChange(first?.code ?? "");
          onChannelChange(settings.channels.find((c) => c.model === first?.code)?.id ?? "");
        }}
      />
      <ConfigSelectField
        name="model"
        label="模型"
        options={modelOptions}
        value={model}
        disabled={locked}
        onChange={(value) => {
          onModelChange(value);
          onChannelChange(settings.channels.find((c) => c.model === value)?.id ?? "");
        }}
      />
      <ConfigSelectField
        name="channelId"
        label="默认渠道"
        options={channelOptions}
        value={channelId}
        onChange={onChannelChange}
      />
    </>
  );
}
