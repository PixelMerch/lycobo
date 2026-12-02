import { expect, it } from "vitest";
import { orderTabs, remainingTabs } from "../../src/web/components/tab-state.js";

const tabs = ["overview", "users", "roles", "menus", "models"];
it("deduplicates tabs and moves pinned entries to the front stably", () => {
  expect(
    orderTabs(["overview", "users", "users", "menus", "roles"], ["overview", "roles"]),
  ).toEqual(["overview", "roles", "users", "menus"]);
});
it("closes left and right tabs while preserving all pinned pages", () => {
  expect(remainingTabs(tabs, ["overview", "users"], "roles", "left")).toEqual(tabs);
  expect(remainingTabs(tabs, ["overview", "models"], "roles", "right")).toEqual([
    "overview",
    "users",
    "roles",
    "models",
  ]);
});
it("protects pinned tabs for current, other and all close operations", () => {
  expect(remainingTabs(tabs, ["overview", "users"], "users", "current")).toEqual(tabs);
  expect(remainingTabs(tabs, ["overview", "users"], "menus", "others")).toEqual([
    "overview",
    "users",
    "menus",
  ]);
  expect(remainingTabs(tabs, ["overview", "users"], "menus", "all")).toEqual(["overview", "users"]);
  expect(remainingTabs(tabs, ["overview"], "missing", "left")).toEqual(tabs);
});
