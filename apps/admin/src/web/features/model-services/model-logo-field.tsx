import { Button, Description, Label, Spinner, Tooltip } from "@heroui/react";
import { IconPlus, IconX } from "@tabler/icons-react";
import { useRef, useState } from "react";
import { z } from "zod";
import { UiIcon } from "../../components/ui-icon";

function renderLogoButtonContent(busy: boolean, value: string | null) {
  if (busy) return <Spinner size="sm" />;
  if (value) return <img src={value} alt="模型 Logo" />;
  return <UiIcon icon={IconPlus} size={22} />;
}

/** 上传并预览模型目录的品牌 Logo。 */
export function ModelLogoField({
  value,
  onChange,
  disabled,
  onBusyChange,
}: {
  value: string | null;
  onChange: (url: string | null) => void;
  disabled: boolean;
  onBusyChange: (busy: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const upload = async (file: File) => {
    setError("");
    if (
      !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
      file.size > 2 * 1024 * 1024
    ) {
      setError("请选择 2MB 以内的 PNG、JPEG 或 WebP 图片");
      return;
    }
    setBusy(true);
    onBusyChange(true);
    try {
      const body = new FormData();
      body.set("file", file);
      const response = await fetch("/api/model-management/catalog/logo", {
        method: "POST",
        credentials: "same-origin",
        body,
        signal: AbortSignal.timeout(20000),
      });
      const result = z
        .object({ message: z.string(), data: z.unknown() })
        .parse(await response.json());
      if (!response.ok) throw new Error(result.message);
      onChange(z.object({ url: z.url() }).parse(result.data).url);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Logo 上传失败，请重试");
    } finally {
      setBusy(false);
      onBusyChange(false);
    }
  };
  return (
    <div className="access-field model-logo-field">
      <Label>模型 Logo</Label>
      <div className="access-field-body">
        <div className="model-logo-tile">
          <Tooltip delay={180} closeDelay={0}>
            <Button
              ref={trigger}
              type="button"
              isIconOnly
              variant="ghost"
              className={`model-logo-upload${value ? " has-logo" : ""}`}
              aria-label={value ? "替换模型 Logo" : "上传模型 Logo"}
              isPending={busy}
              isDisabled={disabled}
              onPress={() => input.current?.click()}
            >
              {renderLogoButtonContent(busy, value)}
            </Button>
            <Tooltip.Content>{value ? "点击替换 Logo" : "上传 Logo"}</Tooltip.Content>
          </Tooltip>
          {value && (
            <Tooltip delay={180} closeDelay={0}>
              <Button
                type="button"
                isIconOnly
                size="sm"
                variant="secondary"
                className="model-logo-remove"
                aria-label="删除模型 Logo"
                isDisabled={disabled || busy}
                onPress={() => {
                  onChange(null);
                  setError("");
                  trigger.current?.focus();
                }}
              >
                <UiIcon icon={IconX} size={14} />
              </Button>
              <Tooltip.Content>删除 Logo</Tooltip.Content>
            </Tooltip>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          hidden
          aria-label="选择模型 Logo"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) void upload(file);
          }}
        />
        <Description>PNG、JPEG、WebP，最大 2MB</Description>
        {error && (
          <p role="alert" className="model-logo-error">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
