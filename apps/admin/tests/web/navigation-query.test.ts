import { expect, it } from "vitest";
import {
  blocksNavigation,
  isPageQuery,
} from "../../src/web/features/navigation-motion/route-query.js";

it("waits only for the destination resource", () => {
  expect(isPageQuery("users", ["admin-access", "users"])).toBe(true);
  expect(isPageQuery("permissions", ["admin-access", "roles"])).toBe(true);
  expect(isPageQuery("menus", ["admin-menus"])).toBe(true);
  expect(isPageQuery("model-services", ["model-services"])).toBe(true);
  expect(isPageQuery("model-channels", ["model-services"])).toBe(true);
  expect(isPageQuery("model-routes", ["model-services"])).toBe(true);
  expect(isPageQuery("users", ["admin-access", "roles"])).toBe(false);
  expect(isPageQuery("users", ["admin-session"])).toBe(false);
  expect(isPageQuery("menus", ["admin-navigation"])).toBe(false);
  expect(isPageQuery("overview", ["admin-access", "users"])).toBe(false);
});

it("does not cover cached data while refreshing in the background", () => {
  expect(blocksNavigation("users", ["admin-access", "users"], undefined)).toBe(true);
  expect(blocksNavigation("users", ["admin-access", "users"], { users: [] })).toBe(false);
  expect(blocksNavigation("menus", ["admin-menus"], { entries: [] })).toBe(false);
  expect(blocksNavigation("users", ["admin-session"], undefined)).toBe(false);
});
