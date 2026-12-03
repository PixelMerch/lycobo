import { expect, test } from "@playwright/test";
import { mockImageApi } from "./image-api-fixture";

test("signed-in inspiration keeps account controls beside the mobile site menu", async ({
  page,
}) => {
  await mockImageApi(page);
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/zh-CN/inspiration");

  const header = page.locator(".public-site-header");
  await expect(header.locator(".header-workspace")).toHaveAttribute("href", "/zh-CN/dashboard");
  await expect(header.locator(".header-workspace")).toBeVisible();
  await expect(header.locator(".account-trigger")).toBeVisible();
  await expect(header.locator(".header-credits")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);

  const menu = header.getByRole("button", { name: "打开导航", exact: true });
  await menu.click();
  const navigation = page.locator(".public-site-mobile-nav");
  await navigation.getByRole("button", { name: "商品图片", exact: true }).click();
  await expect(navigation.getByRole("link", { name: "商品主图", exact: true })).toHaveAttribute(
    "href",
    "/zh-CN/dashboard/commerce/create",
  );
  await expect(navigation.getByRole("link", { name: "FAQ", exact: true })).toHaveAttribute(
    "href",
    /\/zh-CN#questions$/,
  );
  await page.keyboard.press("Escape");
  await expect(navigation).toHaveCount(0);
  await expect(menu).toBeFocused();
});
