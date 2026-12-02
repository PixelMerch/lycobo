import { expect, it } from "vitest";
import {
  expandModelNavigation,
  type NavigationEntry,
} from "../../src/web/features/model-services/pages.js";

const entry: NavigationEntry = {
  id: "configured-model-menu",
  parent_id: null,
  title: "模型服务",
  type: "menu",
  page_id: "model-services",
  permission: "model-services",
  icon: "settings",
  sort_order: 30,
  visible: 1,
  protected: 1,
};
it("projects the existing configured model entry into four child routes", () => {
  const [parent, ...children] = expandModelNavigation([entry]);
  expect(parent).toMatchObject({
    id: entry.id,
    title: entry.title,
    type: "directory",
    page_id: null,
    sort_order: 30,
  });
  expect(children.map((child) => child.page_id)).toEqual([
    "model-services",
    "model-catalog",
    "model-channels",
    "model-routes",
  ]);
  expect(
    children.every(
      (child) => child.parent_id === parent?.id && child.permission === "model-services",
    ),
  ).toBe(true);
  expect(entry.type).toBe("menu");
});
it("preserves visibility and never introduces a model group without a configured entry", () => {
  expect(expandModelNavigation([])).toEqual([]);
  expect(
    expandModelNavigation([{ ...entry, visible: 0 }]).every((item) => item.visible === 0),
  ).toBe(true);
  const unrelated = { ...entry, id: "users", page_id: "users" };
  expect(expandModelNavigation([unrelated])).toEqual([unrelated]);
});
