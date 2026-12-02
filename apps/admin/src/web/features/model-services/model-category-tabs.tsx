import { Tabs } from "@heroui/react";
import type { ReactNode } from "react";

const modelCategories = [
  { id: "all", label: "全部" },
  { id: "image", label: "图片" },
  { id: "video", label: "视频" },
  { id: "music", label: "音乐" },
] as const;

/** 切换模型配置的图片、音乐和视频分类。 */
export function ModelCategoryTabs({
  header,
  value,
  onChange,
  children,
}: {
  header: (tabs: ReactNode) => ReactNode;
  value: string;
  onChange: (category: string) => void;
  children: ReactNode;
}) {
  return (
    <Tabs
      className="model-category-tabs"
      selectedKey={value}
      onSelectionChange={(key) => {
        if (modelCategories.some((category) => category.id === key)) onChange(String(key));
      }}
    >
      {header(
        <Tabs.ListContainer>
          <Tabs.List aria-label="模型分类">
            {modelCategories.map((category) => (
              <Tabs.Tab key={category.id} id={category.id}>
                {category.label}
                <Tabs.Indicator />
              </Tabs.Tab>
            ))}
          </Tabs.List>
        </Tabs.ListContainer>,
      )}
      <Tabs.Panel id={value}>{children}</Tabs.Panel>
    </Tabs>
  );
}
