import { Button, Drawer, Dropdown, Tabs, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import {
  IconCheck,
  IconChevronDown,
  IconLanguage,
  IconLock,
  IconSettings,
  IconX,
} from "@tabler/icons-react";
import { type ReactNode, useEffect, useState } from "react";
import { displayDefaults, setDisplay } from "../features/preferences/display";
import {
  AnimationSettings,
  LayoutSettings,
  RadiusSettings,
  ShortcutSettings,
} from "../features/preferences/settings-panels";
import { requestScreenLock } from "../features/screen-lock/screen-lock";
import "../features/preferences/display.css";
import {
  accents,
  setAccent,
  setLocale,
  useAccent,
  useLocale,
  useTranslate,
} from "../features/theme/preferences";
import { setTheme } from "../features/theme/theme";
import { ThemeToggle } from "./theme-toggle";
import { UiIcon } from "./ui-icon";
import "./header-preferences.css";

function AccentChoices() {
  const selected = useAccent();
  const t = useTranslate();
  return (
    <ToggleButtonGroup
      className="appearance-colors"
      aria-label={t("主题色")}
      selectionMode="single"
      disallowEmptySelection
      selectedKeys={[selected]}
      onSelectionChange={(keys) => {
        const key = [...keys][0];
        if (typeof key === "string") setAccent(key);
      }}
    >
      {accents.map((item) => (
        <ToggleButton
          key={item.id}
          id={item.id}
          className={`accent-option accent-${item.id}`}
          aria-label={t(item.label)}
        >
          <span className="accent-swatch">
            <UiIcon icon={IconCheck} size={18} />
          </span>
          <span>{t(item.label)}</span>
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );
}
function LanguageMenu({ compact = true }: { compact?: boolean }) {
  const locale = useLocale();
  const t = useTranslate();
  return (
    <Dropdown>
      <Button
        isIconOnly={compact}
        variant={compact ? "ghost" : "secondary"}
        className={compact ? "header-icon-button" : "preferences-language"}
        aria-label={t("语言")}
      >
        <UiIcon icon={IconLanguage} size={18} />
        {!compact && (
          <>
            <span>{{ en: "English", "zh-TW": "繁體中文", "zh-CN": "简体中文" }[locale]}</span>
            <UiIcon icon={IconChevronDown} size={14} />
          </>
        )}
      </Button>
      <Dropdown.Popover placement="bottom end">
        <Dropdown.Menu
          aria-label={t("语言")}
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[locale]}
          onAction={(key) => {
            if (key === "zh-CN" || key === "zh-TW" || key === "en") setLocale(key);
          }}
        >
          {[
            { id: "zh-CN", label: "简体中文" },
            { id: "zh-TW", label: "繁體中文" },
            { id: "en", label: "English" },
          ].map((item) => (
            <Dropdown.Item key={item.id} id={item.id} textValue={item.label}>
              {item.label}
              <Dropdown.ItemIndicator />
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown.Popover>
    </Dropdown>
  );
}
/** 显示页头的语言和界面设置入口。 */
export function HeaderPreferences({ utilities }: { utilities?: ReactNode }) {
  const t = useTranslate();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener("admin-open-settings", show);
    return () => window.removeEventListener("admin-open-settings", show);
  }, []);
  return (
    <>
      {utilities}
      <span className="header-language">
        <LanguageMenu />
      </span>
      <Button
        isIconOnly
        variant="ghost"
        className="header-icon-button header-lock"
        aria-label="锁定屏幕"
        onPress={requestScreenLock}
      >
        <UiIcon icon={IconLock} size={18} />
      </Button>
      <Drawer isOpen={open} onOpenChange={setOpen}>
        <Button isIconOnly variant="ghost" className="header-icon-button" aria-label={t("设置")}>
          <UiIcon icon={IconSettings} size={18} />
        </Button>
        <Drawer.Backdrop>
          <Drawer.Content placement="right" className="preferences-drawer">
            <Drawer.Dialog>
              <Drawer.Header>
                <Drawer.Heading>偏好设置</Drawer.Heading>
                <Button isIconOnly slot="close" variant="ghost" aria-label={t("关闭设置")}>
                  <UiIcon icon={IconX} size={18} />
                </Button>
              </Drawer.Header>
              <Drawer.Body>
                <Tabs className="preferences-tabs" defaultSelectedKey="appearance">
                  <Tabs.ListContainer>
                    <Tabs.List aria-label="偏好设置分类">
                      {[
                        { id: "appearance", label: "外观" },
                        { id: "layout", label: "布局" },
                        { id: "animation", label: "动画" },
                        { id: "shortcuts", label: "快捷键" },
                      ].map((tab) => (
                        <Tabs.Tab key={tab.id} id={tab.id}>
                          {tab.label}
                          <Tabs.Indicator />
                        </Tabs.Tab>
                      ))}
                    </Tabs.List>
                  </Tabs.ListContainer>
                  <Tabs.Panel id="appearance">
                    <div className="preference-sections">
                      <section>
                        <h3>{t("外观模式")}</h3>
                        <ThemeToggle />
                      </section>
                      <section>
                        <h3>{t("主题色")}</h3>
                        <AccentChoices />
                      </section>
                      <RadiusSettings />
                      <section>
                        <h3>{t("语言")}</h3>
                        <LanguageMenu compact={false} />
                        <p>{t("语言用于导航和顶部工具栏，业务内容保留中文。")}</p>
                      </section>
                    </div>
                  </Tabs.Panel>
                  <Tabs.Panel id="layout">
                    <LayoutSettings />
                  </Tabs.Panel>
                  <Tabs.Panel id="animation">
                    <AnimationSettings />
                  </Tabs.Panel>
                  <Tabs.Panel id="shortcuts">
                    <ShortcutSettings />
                  </Tabs.Panel>
                </Tabs>
              </Drawer.Body>
              <Drawer.Footer>
                <Button
                  variant="secondary"
                  onPress={() => {
                    setDisplay({ ...displayDefaults });
                    setTheme("system");
                    setAccent("default");
                    setLocale("zh-CN");
                  }}
                >
                  {t("恢复默认")}
                </Button>
              </Drawer.Footer>
            </Drawer.Dialog>
          </Drawer.Content>
        </Drawer.Backdrop>
      </Drawer>
    </>
  );
}
