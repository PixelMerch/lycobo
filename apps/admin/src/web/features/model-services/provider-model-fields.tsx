import { FieldError, Input, Label, ListBox, Select, TextField } from "@heroui/react";
import type { Settings } from "./client";
export type ProviderModelBinding = {
  providerId: string;
  upstreamModel: string;
};

/** 同一个目录模型可按中转站设置不同的实际调用名。 */
/** 为目录模型配置各中转站的实际调用名。 */
export function ProviderModelFields({
  providers,
  value,
  onChange,
  disabled,
}: {
  providers: Settings["providers"];
  value: ProviderModelBinding[];
  onChange: (bindings: ProviderModelBinding[]) => void;
  disabled: boolean;
}) {
  return (
    <>
      <Select
        className="access-field"
        selectionMode="multiple"
        placeholder="选择中转站"
        value={value.map((item) => item.providerId)}
        isDisabled={disabled}
        onChange={(keys) => {
          if (Array.isArray(keys))
            onChange(
              keys
                .filter((key): key is string => typeof key === "string")
                .map(
                  (providerId) =>
                    value.find((item) => item.providerId === providerId) ?? {
                      providerId,
                      upstreamModel: "",
                    },
                ),
            );
        }}
      >
        <Label>中转站</Label>
        <Select.Trigger>
          <Select.Value />
          <Select.Indicator />
        </Select.Trigger>
        <Select.Popover>
          <ListBox>
            {providers.map((provider) => (
              <ListBox.Item key={provider.id} id={provider.id} textValue={provider.name}>
                {provider.name}
                <ListBox.ItemIndicator />
              </ListBox.Item>
            ))}
          </ListBox>
        </Select.Popover>
      </Select>
      {value.map((binding) => (
        <div className="model-provider-row" key={binding.providerId}>
          <span className="model-provider-name">
            {providers.find((provider) => provider.id === binding.providerId)?.name}
          </span>
          <TextField
            className="access-field"
            isRequired
            isDisabled={disabled}
            value={binding.upstreamModel}
            onChange={(upstreamModel) =>
              onChange(
                value.map((item) =>
                  item.providerId === binding.providerId ? { ...item, upstreamModel } : item,
                ),
              )
            }
          >
            <Label>调用模型</Label>
            <div className="access-field-body">
              <Input placeholder="此中转站实际使用的模型名称" maxLength={160} />
              <FieldError />
            </div>
          </TextField>
        </div>
      ))}
    </>
  );
}
