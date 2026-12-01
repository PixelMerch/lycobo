import { expect, it } from "vitest";
import {
  type MenuEntry,
  type MenuInput,
  validateMenu,
} from "../src/server/features/auth/menu-catalog.js";

const directory: MenuEntry = {
  id: crypto.randomUUID(),
  parent_id: null,
  title: "系统管理",
  type: "directory",
  page_id: null,
  permission: "",
  icon: "settings",
  sort_order: 10,
  visible: 1,
  protected: 1,
};
const menu: MenuEntry = {
  ...directory,
  id: crypto.randomUUID(),
  parent_id: directory.id,
  type: "menu",
  page_id: "menus",
  permission: "menus",
  title: "菜单管理",
};
const input = (row: MenuEntry): MenuInput => ({
  parentId: row.parent_id,
  title: row.title,
  type: row.type,
  pageId: row.page_id,
  permission: row.permission,
  icon: "menu",
  sortOrder: 10,
  visible: !!row.visible,
});
it("protects the menu administration entry while permitting cosmetic changes", () => {
  expect(() =>
    validateMenu({ ...input(menu), title: "导航管理" }, [directory, menu], menu.id),
  ).not.toThrow();
  expect(() =>
    validateMenu({ ...input(menu), visible: false }, [directory, menu], menu.id),
  ).toThrow("MENU_PROTECTED");
  expect(() =>
    validateMenu({ ...input(directory), parentId: menu.id }, [directory, menu], directory.id),
  ).toThrow();
});
it("rejects cycles and invalid or duplicate routes", () => {
  const child = {
    ...directory,
    id: crypto.randomUUID(),
    parent_id: directory.id,
    protected: 0,
  };
  expect(() =>
    validateMenu(
      { ...input(directory), parentId: child.id },
      [{ ...directory, protected: 0 }, child],
      directory.id,
    ),
  ).toThrow("MENU_CYCLE");
  expect(() =>
    validateMenu({ ...input(menu), pageId: "https://evil.example" }, [directory]),
  ).toThrow("MENU_TARGET_INVALID");
  expect(() => validateMenu(input(menu), [directory, menu])).toThrow("MENU_DUPLICATE_TARGET");
});
it("button metadata only binds a registered action on its own parent page", () => {
  const button: MenuInput = {
    ...input(menu),
    parentId: menu.id,
    pageId: null,
    type: "button",
    permission: "menus:edit",
    title: "编辑",
  };
  expect(() => validateMenu(button, [directory, menu])).not.toThrow();
  expect(() => validateMenu({ ...button, permission: "users:edit" }, [directory, menu])).toThrow(
    "MENU_BUTTON_INVALID",
  );
  expect(() =>
    validateMenu({ ...button, permission: "menus:execute-arbitrary" }, [directory, menu]),
  ).toThrow("MENU_BUTTON_INVALID");
});
