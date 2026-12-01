import { Kbd, Label, Switch, ToggleButton, ToggleButtonGroup } from "@heroui/react";
import {
  IconFocusCentered,
  IconLayoutNavbar,
  IconLayoutSidebar,
  IconLayoutSidebarLeftCollapse,
} from "@tabler/icons-react";
import { UiIcon } from "../../components/ui-icon";
import { isPageAnimation, pageAnimations } from "../navigation-motion/page-presets";
import { setDisplay, useDisplayPreferences } from "./display";
import { controlRadii, isControlRadius } from "./schema";

/** 显示和修改后台控件圆角。 */
export function RadiusSettings() {
  const prefs = useDisplayPreferences();
  return (
    <section>
      <h3>圆角</h3>
      <ToggleButtonGroup
        className="radius-choices"
        aria-label="控件圆角"
        selectionMode="single"
        disallowEmptySelection
        selectedKeys={[String(prefs.radius)]}
        onSelectionChange={(keys) => {
          const radius = Number([...keys][0]);
          if (isControlRadius(radius)) setDisplay({ radius });
        }}
      >
        {controlRadii.map((radius) => (
          <ToggleButton key={radius} id={String(radius)}>
            {radius}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>
      <p>统一按钮、输入框、选择器、分页与分段控件的圆角。</p>
    </section>
  );
}

function SettingSwitch({
  label,
  value,
  onChange,
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <Switch className="preference-switch" isSelected={value} onChange={onChange}>
      <Switch.Content>
        <Label>{label}</Label>
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
      </Switch.Content>
    </Switch>
  );
}
/** 修改后台布局与内容宽度偏好。 */
export function LayoutSettings() {
  const prefs = useDisplayPreferences();
  return (
    <div className="preference-sections">
      <section>
        <h3>导航布局</h3>
        <ToggleButtonGroup
          className="layout-choices"
          aria-label="导航布局"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[prefs.layout]}
          onSelectionChange={(keys) => {
            const value = [...keys][0];
            if (value === "sidebar" || value === "compact" || value === "top" || value === "focus")
              setDisplay({ layout: value });
          }}
        >
          {[
            { id: "sidebar", label: "侧边导航", icon: IconLayoutSidebar },
            {
              id: "compact",
              label: "紧凑导航",
              icon: IconLayoutSidebarLeftCollapse,
            },
            { id: "top", label: "顶部导航", icon: IconLayoutNavbar },
            { id: "focus", label: "内容专注", icon: IconFocusCentered },
          ].map((item) => (
            <ToggleButton key={item.id} id={item.id} className={`layout-choice layout-${item.id}`}>
              <span className="layout-preview" aria-hidden="true">
                <span className="layout-preview-side" />
                <span className="layout-preview-head" />
                <span className="layout-preview-main">
                  <i />
                  <i />
                  <i />
                </span>
              </span>
              <span>
                <UiIcon icon={item.icon} size={14} />
                {item.label}
              </span>
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </section>
      <section>
        <h3>内容宽度</h3>
        <ToggleButtonGroup
          aria-label="内容宽度"
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[prefs.content]}
          onSelectionChange={(keys) => {
            const content = [...keys][0];
            if (content === "fluid" || content === "fixed") setDisplay({ content });
          }}
        >
          <ToggleButton id="fluid">流式</ToggleButton>
          <ToggleButton id="fixed">定宽</ToggleButton>
        </ToggleButtonGroup>
      </section>
      <section>
        <h3>页面元素</h3>
        <SettingSwitch
          label="显示多页签"
          value={prefs.tabs}
          onChange={(tabs) => setDisplay({ tabs })}
        />
        <SettingSwitch
          label="显示面包屑"
          value={prefs.breadcrumb}
          onChange={(breadcrumb) => setDisplay({ breadcrumb })}
        />
      </section>
    </div>
  );
}
/** 渲染页面动效和进度反馈偏好。 */
export function AnimationSettings() {
  const prefs = useDisplayPreferences();
  return (
    <div className="preference-sections">
      <section>
        <h3>动画</h3>
        <SettingSwitch
          label="启用界面动画"
          value={prefs.animations}
          onChange={(animations) => setDisplay({ animations })}
        />
        <p>系统开启减少动态效果时，优先遵循系统设置。</p>
      </section>
      <section>
        <h3>页面切换</h3>
        <SettingSwitch
          label="页面切换进度条"
          value={prefs.progress}
          onChange={(progress) => setDisplay({ progress })}
        />
        <SettingSwitch
          label="页面切换 Loading"
          value={prefs.pageLoading}
          onChange={(pageLoading) => setDisplay({ pageLoading })}
        />
        <ToggleButtonGroup
          className="animation-presets"
          aria-label="页面切换动画"
          isDisabled={!prefs.animations}
          selectionMode="single"
          disallowEmptySelection
          selectedKeys={[prefs.animation]}
          onSelectionChange={(keys) => {
            const animation = [...keys][0];
            if (isPageAnimation(animation)) setDisplay({ animation });
          }}
        >
          {pageAnimations.map((preset) => (
            <ToggleButton
              key={preset.id}
              id={preset.id}
              data-preset={preset.id}
              aria-label={preset.label}
            >
              <span className="animation-preview" aria-hidden="true">
                <span />
              </span>
              <span>{preset.label}</span>
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
        <p>切换页面时即时应用所选效果。</p>
      </section>
    </div>
  );
}
/** 设置管理界面键盘快捷键。 */
export function ShortcutSettings() {
  const prefs = useDisplayPreferences();
  return (
    <div className="preference-sections">
      <section>
        <h3>键盘操作</h3>
        <SettingSwitch
          label="启用快捷键"
          value={prefs.shortcuts}
          onChange={(shortcuts) => setDisplay({ shortcuts })}
        />
      </section>
      <dl className="shortcut-list">
        {[
          { label: "搜索页面", key: "⌘ / Ctrl + K" },
          { label: "打开偏好设置", key: "Alt + S" },
          { label: "刷新当前页面", key: "Alt + R" },
          { label: "展开 / 收起侧栏", key: "Alt + B" },
          { label: "锁定屏幕", key: "Alt + L" },
        ].map((item) => (
          <div key={item.key}>
            <dt>{item.label}</dt>
            <dd>
              <Kbd>{item.key}</Kbd>
            </dd>
          </div>
        ))}
      </dl>
      <p>Alt 快捷键在输入文字或打开弹窗时暂停；关闭弹窗仍可使用 Esc。</p>
    </div>
  );
}
