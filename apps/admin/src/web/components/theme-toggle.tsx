import { ToggleButton, ToggleButtonGroup, Tooltip } from "@heroui/react";
import { IconDeviceDesktop, IconMoon, IconSun } from "@tabler/icons-react";
import { useTranslate } from "../features/theme/preferences";
import { setTheme, useThemePreference } from "../features/theme/theme";
import { UiIcon } from "./ui-icon";

/** 切换后台浅色、深色或系统主题。 */
export function ThemeToggle() {
  const t = useTranslate();
  const preference = useThemePreference();
  return (
    <ToggleButtonGroup
      className="appearance-mode"
      aria-label={t("外观模式")}
      size="sm"
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[preference]}
      onSelectionChange={(keys) => {
        const key = [...keys][0];
        if (key === "light" || key === "dark" || key === "system") setTheme(key);
      }}
    >
      {(
        [
          { id: "light", label: "浅色", icon: IconSun },
          { id: "dark", label: "深色", icon: IconMoon },
          { id: "system", label: "跟随系统", icon: IconDeviceDesktop },
        ] as const
      ).map((item) => (
        <Tooltip key={item.id}>
          <ToggleButton id={item.id} aria-label={t(item.label)}>
            <UiIcon icon={item.icon} size={18} />
          </ToggleButton>
          <Tooltip.Content>{t(item.label)}</Tooltip.Content>
        </Tooltip>
      ))}
    </ToggleButtonGroup>
  );
}
