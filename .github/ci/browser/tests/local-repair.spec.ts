import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { apiFixture, mockImageApi, mockImageEvents } from "./image-api-fixture";

const sourceId = "a5587123-0000-4000-8000-000000000001";
const jobId = "a5587123-0000-4000-8000-000000000002";
const outputId = "a5587123-0000-4000-8000-000000000003";
const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024"><rect width="1024" height="1024" fill="#ddd"/></svg>';

test("multiple repair regions retain original coordinates, submit one image and preserve the original", async ({
  page,
}) => {
  await mockImageEvents(page);
  const original = {
    id: sourceId,
    public_id: "P00000001",
    task_public_id: null,
    kind: "output",
    width: 1024,
    height: 1024,
    bytes: 1024,
    created_at: "2026-10-21T01:00:00.000Z",
    model: "gpt-image-2.6",
    prompt: "原始商品图",
  };
  const saved = {
    ...original,
    id: "a5587123-0000-4000-8000-000000000004",
    public_id: "P00000004",
    kind: "reference",
    prompt: "圣诞印花",
  };
  await page.route("**/api/v1/image-assets?*", (route) => {
    const params = new URL(route.request().url()).searchParams;
    const uploads = params.get("kind") === "reference" || params.has("favorite");
    return route.fulfill({ json: apiFixture({ data: uploads ? [saved] : [original] }) });
  });
  await page.route("**/api/v1/image-assets/**/content*", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: svg.replace(
        'width="1024" height="1024"',
        'width="256" height="256" viewBox="0 0 1024 1024"',
      ),
    }),
  );
  let submitted: Record<string, unknown> | undefined;
  let attempts = 0;
  let firstKey: string | undefined;
  const uploaded: string[] = [];
  await page.route("**/api/v1/image-assets", (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    const uploadId = crypto.randomUUID();
    uploaded.push(uploadId);
    return route.fulfill({ status: 202, json: apiFixture({ uploadId }) });
  });
  await page.route("**/api/v1/image-tasks", async (route) => {
    if (route.request().method() !== "POST")
      return route.fulfill({ json: apiFixture({ data: [] }) });
    const input = route.request().postDataJSON();
    attempts++;
    if (attempts === 1) {
      submitted = input;
      firstKey = route.request().headers()["idempotency-key"];
      return route.abort("failed");
    }
    expect(input).toEqual(submitted);
    expect(route.request().headers()["idempotency-key"]).toBe(firstKey);
    return route.fulfill({ status: 202, json: apiFixture({ id: jobId, replayed: true }) });
  });
  let completed = false;
  let details = 0;
  await page.route(
    (url) =>
      url.pathname === `/api/v1/image-tasks/${jobId}` ||
      (url.pathname === "/api/v1/image-tasks/status" && url.searchParams.get("ids") === jobId),
    (route) => {
      details++;
      const job = {
        id: jobId,
        public_id: "WREPAIR01",
        organization_id: crypto.randomUUID(),
        user_id: crypto.randomUUID(),
        model: "gpt-image-2.5",
        prompt: "局部修改版",
        resolution: "1K",
        aspect_ratio: "1:1",
        requested_count: 1,
        status: completed ? "succeeded" : "running",
        created_at: "2026-10-21T01:00:00.000Z",
        completed_at: completed ? "2026-10-21T01:01:00.000Z" : null,
        items: [
          {
            id: crypto.randomUUID(),
            position: 0,
            status: completed ? "succeeded" : "running",
            output_asset_id: completed ? outputId : null,
            output_public_id: "P00000002",
            error_code: null,
            width: 1024,
            height: 1024,
            worker_id: "fixture",
          },
        ],
      };
      const status = new URL(route.request().url()).pathname.endsWith("/status");
      return route.fulfill({ json: apiFixture(status ? { data: [job] } : job) });
    },
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/commerce/create");
  await page.getByRole("button", { name: "打开素材库", exact: true }).click();
  await page.getByRole("button", { name: "查看图片：原始商品图", exact: true }).click();
  const viewer = page.getByRole("dialog", { name: "图片预览", exact: true });
  await viewer.getByRole("button", { name: "局部编辑", exact: true }).click();
  const canvas = viewer.getByRole("region", { name: "局部编辑画布", exact: true });
  await expect(canvas.locator("canvas").first()).toBeVisible();
  // No region and no description yet: the submit action stays disabled instead
  // of reporting a validation error after a click.
  const generateButton = viewer.getByRole("button", { name: "立即生成", exact: true });
  await expect(generateButton).toBeDisabled();
  const bounds = await canvas.boundingBox();
  if (!bounds) throw new Error("Repair canvas has no bounds");
  await expect(viewer.locator(".image-preview")).toHaveCSS("transform", "none");
  const imageBounds = await viewer.locator(".image-preview-image").boundingBox();
  if (!imageBounds) throw new Error("Source image has no bounds");
  expect(
    await viewer
      .locator(".image-preview-image")
      .evaluate((node: HTMLImageElement) => node.naturalWidth),
  ).toBe(256);
  const edge = imageBounds.width;
  const origin = { x: imageBounds.x, y: imageBounds.y };
  await page.mouse.move(origin.x + edge * 0.1, origin.y + edge * 0.1);
  await page.mouse.down();
  await page.mouse.move(origin.x + edge * 0.4, origin.y + edge * 0.3, { steps: 8 });
  await page.mouse.up();
  await viewer
    .getByRole("textbox", { name: "区域 1 修改说明", exact: true })
    .fill("将标题改成柔软舒适");
  // Resize the right-middle handle; the coordinates remain in original pixels.
  await page.mouse.move(origin.x + edge * 0.4, origin.y + edge * 0.2);
  await page.mouse.down();
  await page.mouse.move(origin.x + edge * 0.5, origin.y + edge * 0.2, { steps: 6 });
  await page.mouse.up();
  await expect(viewer.getByRole("spinbutton")).toHaveCount(0);
  await canvas.hover();
  await page.mouse.wheel(0, -200);
  await expect(viewer.getByLabel("画布缩放比例")).toHaveText("92%");
  await viewer.getByRole("button", { name: "添加区域", exact: true }).click();
  await viewer.getByRole("textbox", { name: "区域 2 修改说明", exact: true }).fill("去掉脚袋");
  const firstArea = viewer.getByRole("region", { name: "区域 1", exact: true });
  const secondArea = viewer.getByRole("region", { name: "区域 2", exact: true });
  const secondNote = secondArea.getByRole("textbox", { name: "区域 2 修改说明", exact: true });
  const mentionMenu = page.getByRole("dialog", { name: "引用图片" });
  await secondNote.press("End");
  await page.keyboard.insertText("@");
  await mentionMenu.getByRole("tab", { name: "素材", exact: true }).click();
  await expect(mentionMenu.getByRole("option", { name: /P00000001/ })).toBeDisabled();
  await mentionMenu.getByRole("tab", { name: "收藏", exact: true }).click();
  await expect(mentionMenu.getByRole("option", { name: saved.public_id })).toBeEnabled();
  await page.keyboard.press("Escape");
  await expect(mentionMenu).toBeHidden();
  await expect(viewer).toBeVisible();
  const firstNote = firstArea.getByRole("textbox", { name: "区域 1 修改说明", exact: true });
  await firstNote.press("End");
  await page.keyboard.insertText("@");
  await mentionMenu.getByRole("tab", { name: "图片", exact: true }).click();
  await mentionMenu.getByRole("textbox", { name: "搜索图片" }).fill("圣诞印花");
  await mentionMenu.getByRole("option", { name: saved.public_id }).click();
  await expect(firstNote.locator('[data-reference="@图片1"]')).toHaveCount(1);
  await expect(firstNote).toBeFocused();
  await expect(firstArea.locator(".reference-tile")).toHaveCount(1);
  await expect(secondArea.locator(".reference-tile")).toHaveCount(0);
  const firstInput = firstArea.locator("input[type=file]");
  const secondInput = secondArea.locator("input[type=file]");
  const files = ["angled-level", "angled-overhead", "bed-end", "close-up", "draped", "fabric"].map(
    (name) => ({
      name: `${name}.webp`,
      mimeType: "image/webp",
      buffer: readFileSync(
        new URL(`../fixtures/studio/textile-views/${name}.webp`, import.meta.url),
      ),
    }),
  );
  await firstInput.setInputFiles(files.slice(0, 2));
  await expect(firstArea.locator(".reference-tile")).toHaveCount(3);
  await secondInput.setInputFiles(files.slice(3));
  await expect(secondArea.getByRole("alert")).toContainText("最多添加 2 张参考图");
  await expect(secondArea.locator(".reference-tile")).toHaveCount(0);
  await secondInput.setInputFiles(files.slice(3, 5));
  await expect(secondArea.locator(".reference-tile")).toHaveCount(2);
  await expect(firstInput).toBeDisabled();
  await expect(secondInput).toBeDisabled();
  await secondNote.fill("去掉脚袋，颜色参考 ");
  await secondNote.press("End");
  await page.keyboard.insertText("@");
  await expect(mentionMenu.getByRole("option", { name: saved.public_id })).toBeDisabled();
  await mentionMenu.getByRole("option", { name: "draped.webp", exact: true }).click();
  await expect(secondNote.locator('[data-reference="@图片2"]')).toHaveCount(1);
  await expect(secondNote).toBeFocused();
  // 桌面端悬停缩略图后才显示角上的删除按钮。
  await secondArea.locator(".reference-tile").first().hover();
  await secondArea
    .getByRole("button", { name: /^移除参考图/ })
    .first()
    .click();
  await expect(secondNote.locator('[data-reference="@图片1"]')).toHaveCount(1);
  await secondInput.setInputFiles(files.slice(5));
  await expect(secondArea.locator(".reference-tile")).toHaveCount(2);
  await secondArea
    .getByRole("button", { name: /^查看参考图/ })
    .first()
    .click();
  await expect(page.locator(".browse-image-dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".browse-image-dialog")).toHaveCount(0);
  await viewer.getByRole("button", { name: "返回详情", exact: true }).click();
  await viewer.getByRole("button", { name: "关闭图片预览", exact: true }).click();
  await page.getByRole("button", { name: "查看图片：原始商品图", exact: true }).click();
  await viewer.getByRole("button", { name: "局部编辑", exact: true }).click();
  await expect(secondNote.locator('[data-reference="@图片1"]')).toHaveCount(1);
  await expect(firstArea.locator(".reference-tile")).toHaveCount(3);
  await expect(secondArea.locator(".reference-tile")).toHaveCount(2);
  await viewer.getByRole("button", { name: "区域 2", exact: true }).click();
  await page.screenshot({ path: "/tmp/lycobo-local-repair-desktop.png" });
  await expect(generateButton).toBeEnabled();
  await generateButton.click();
  await expect(viewer.getByRole("button", { name: "确认上次提交", exact: true })).toBeVisible();
  expect(submitted).toMatchObject({
    model: "gpt-image-2.5",
    count: 1,
    referenceAssetIds: expect.arrayContaining([sourceId, saved.id, ...uploaded]),
    resolution: "1.5K",
    aspectRatio: "1:1",
  });
  expect(uploaded).toHaveLength(4);
  expect(submitted).toHaveProperty("referenceAssetIds.1", saved.id);
  expect(submitted?.referenceAssetIds).toHaveLength(6);
  expect(submitted).toHaveProperty("referenceAssetIds.0", sourceId);
  expect(submitted?.prompt).toContain("区域 2 的参考图2（@图片2）是第6张图片");
  expect(submitted?.prompt).toContain("去掉脚袋，颜色参考 @图片1");
  expect(submitted?.prompt).toContain("将标题改成柔软舒适");
  expect(submitted?.userPrompt).toBe("将标题改成柔软舒适@图片1\n去掉脚袋，颜色参考 @图片1");
  expect(submitted?.prompt).toContain("区域 2：");
  const firstRegion = String(submitted?.prompt).match(
    /区域 1：左上角 \((\d+), (\d+)\)，宽 (\d+)，高 (\d+)/,
  );
  if (!firstRegion) throw new Error("Missing submitted region coordinates");
  expect(Math.abs(Number(firstRegion[1]) - 102)).toBeLessThan(3);
  expect(Math.abs(Number(firstRegion[2]) - 102)).toBeLessThan(3);
  expect(Math.abs(Number(firstRegion[3]) - 410)).toBeLessThan(4);
  expect(Math.abs(Number(firstRegion[4]) - 205)).toBeLessThan(4);
  expect(submitted?.prompt).toContain("区域 2：左上角 (307, 307)，宽 307，高 307");
  await viewer.getByRole("button", { name: "确认上次提交", exact: true }).click();
  await expect.poll(() => details).toBe(1);
  const generatingButton = viewer.getByRole("button", { name: "正在生成", exact: true });
  await expect(generatingButton).toHaveAttribute("data-submit-state", "loading");
  await expect(generatingButton).toHaveText("正在生成");
  await expect(generatingButton.locator('[data-slot="spinner"]')).toBeVisible();
  await expect(page.locator(".toast-region--bottom-end .toast")).toHaveCount(0);
  await new Promise((resolve) => setTimeout(resolve, 6500));
  expect(details).toBe(1);
  completed = true;
  await page.evaluate(
    (id) =>
      window.dispatchEvent(
        new CustomEvent("fixture:realtime", {
          detail: {
            type: "image.updated",
            id: "1",
            data: { id: "1", kind: "task", resourceId: id },
          },
        }),
      ),
    jobId,
  );
  // Progress is announced in the bottom-right notice instead of inside the form.
  const notice = page.locator(".toast-region--bottom-end .toast").first();
  await expect(notice).toContainText("修改版已生成");
  await expect
    .poll(async () => {
      const noticeBox = await notice.boundingBox();
      const viewport = page.viewportSize();
      if (!noticeBox || !viewport) return Infinity;
      return Math.max(
        viewport.width - (noticeBox.x + noticeBox.width),
        viewport.height - (noticeBox.y + noticeBox.height),
      );
    })
    .toBeLessThan(40);
  await expect(viewer.locator(".repair-message")).toHaveCount(0);
  await viewer.getByRole("button", { name: "查看修改版", exact: true }).click();
  await expect(viewer).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "素材库", exact: true })).toHaveCount(0);
  await expect(page).toHaveURL(new RegExp(`/commerce/create\\?task=${jobId}$`));
  const record = page.locator(`#job-${jobId}`);
  await expect(record).toBeVisible();
  await expect(record).toContainText("WREPAIR01");
  const top = await record.evaluate((node) => node.getBoundingClientRect().top);
  expect(top).toBeGreaterThanOrEqual(60);
  expect(top).toBeLessThan(180);
  expect(attempts).toBe(2);
  expect(uploaded).toHaveLength(4);
});

test("repair regions remain usable on a narrow screen", async ({ page }) => {
  await mockImageApi(page);
  await page.route("**/api/v1/image-assets?*", (route) =>
    route.fulfill({
      json: apiFixture({
        data: [
          {
            id: sourceId,
            public_id: "P00000001",
            kind: "output",
            width: 1024,
            height: 1024,
            bytes: 1024,
            created_at: "2026-10-21T01:00:00.000Z",
            model: "gpt-image-2",
            prompt: "原始商品图",
          },
        ],
      }),
    }),
  );
  await page.route("**/api/v1/image-assets/**/content*", (route) =>
    route.fulfill({ contentType: "image/svg+xml", body: svg }),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/v1/image-tasks?*", (route) =>
    route.fulfill({
      json: apiFixture({
        data: [
          {
            id: crypto.randomUUID(),
            organization_id: crypto.randomUUID(),
            user_id: crypto.randomUUID(),
            model: "gpt-image-2",
            prompt: "原始商品图",
            resolution: "1K",
            aspect_ratio: "1:1",
            requested_count: 1,
            status: "succeeded",
            created_at: "2026-10-21T01:00:00Z",
            completed_at: "2026-10-21T01:01:00Z",
            items: [
              {
                id: crypto.randomUUID(),
                position: 0,
                status: "succeeded",
                output_asset_id: sourceId,
                width: 1024,
                height: 1024,
                error_code: null,
                worker_id: "fixture",
              },
            ],
          },
        ],
      }),
    }),
  );
  await page.goto("/commerce/create");
  await page.getByRole("radio", { name: "历史记录", exact: true }).click();
  await page.getByRole("button", { name: "预览图片 1", exact: true }).click();
  const viewer = page.getByRole("dialog", { name: "图片预览", exact: true });
  await viewer.getByRole("button", { name: "局部编辑", exact: true }).click();
  await viewer.getByRole("button", { name: "添加区域", exact: true }).click();
  await viewer.getByRole("textbox", { name: "区域 1 修改说明", exact: true }).fill("修改局部颜色");
  await viewer.getByRole("button", { name: "删除区域 1", exact: true }).click();
  await expect(viewer.getByRole("textbox", { name: "区域 1 修改说明", exact: true })).toHaveCount(
    0,
  );
  expect(await viewer.evaluate((element) => element.scrollWidth <= window.innerWidth)).toBe(true);
});

test("local edit optimizes only the selected region and can restore its prompt", async ({
  page,
}) => {
  await mockImageApi(page);
  await page.route("**/api/v1/image-assets?*", (route) =>
    route.fulfill({
      json: apiFixture({
        data: [
          {
            id: sourceId,
            public_id: "P00000001",
            kind: "output",
            width: 1024,
            height: 1024,
            bytes: 1024,
            created_at: "2026-10-21T01:00:00.000Z",
            model: "gpt-image-2.6",
            prompt: "原始商品图",
          },
        ],
      }),
    }),
  );
  await page.route("**/api/v1/image-assets/**/content*", (route) =>
    route.fulfill({ contentType: "image/svg+xml", body: svg }),
  );
  const original = "给被子加上 @图片1 的圣诞图案";
  const rewritten = "只在被面转印 @图片1 的圣诞图案，保留褶皱、纹理和光影。";
  const requests: unknown[] = [];
  let release = () => {};
  const canRespond = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/v1/prompt-optimizations", async (route) => {
    requests.push(route.request().postDataJSON());
    await canRespond;
    await route.fulfill({
      contentType: "text/event-stream",
      body: `event: complete\ndata: ${JSON.stringify({ text: rewritten })}\n\n`,
    });
  });

  await page.goto("/commerce/create");
  await page.getByRole("button", { name: "打开素材库", exact: true }).click();
  await page.getByRole("button", { name: "查看图片：原始商品图", exact: true }).click();
  const viewer = page.getByRole("dialog", { name: "图片预览", exact: true });
  await viewer.getByRole("button", { name: "局部编辑", exact: true }).click();
  const add = viewer.getByRole("button", { name: "添加区域", exact: true });
  await add.click();
  await add.click();
  const area = viewer.getByRole("region", { name: "区域 1", exact: true });
  const first = area.getByRole("textbox", { name: "区域 1 修改说明", exact: true });
  const second = viewer.getByRole("textbox", { name: "区域 2 修改说明", exact: true });
  await first.fill(original);
  await second.fill("保留盒子");
  const generate = viewer.getByRole("button", { name: /立即生成/ });
  await expect(generate).toBeEnabled();
  const optimize = area.getByRole("button", { name: "AI 优化提示词" });
  const confirm = area.getByRole("group", { name: "确认优化提示词" });
  await optimize.click();
  await expect(confirm.getByText(/消耗 1 积分/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(confirm).toBeHidden();
  await expect(viewer).toBeVisible();
  await expect(page.getByRole("dialog", { name: "退出局部编辑？", exact: true })).toBeHidden();
  expect(requests).toEqual([]);
  await optimize.click();
  await confirm.getByRole("button", { name: "确认优化" }).click();
  try {
    await expect.poll(() => requests).toEqual([{ tool: "local-edit", prompt: original }]);
    await expect(generate).toBeDisabled();
    await second.fill("保留礼盒的原有颜色");
  } finally {
    release();
  }
  await expect(first).toHaveText(rewritten);
  await expect(second).toHaveValue("保留礼盒的原有颜色");
  await expect(generate).toBeEnabled();
  await area.getByRole("button", { name: "恢复优化前的提示词" }).click();
  await expect(first).toHaveText(original);
});

test("closing with unsubmitted regions asks first and then clears the draft", async ({ page }) => {
  await mockImageApi(page);
  await page.route("**/api/v1/image-assets?*", (route) =>
    route.fulfill({
      json: apiFixture({
        data: [
          {
            id: sourceId,
            public_id: "P00000001",
            kind: "output",
            width: 1024,
            height: 1024,
            bytes: 1024,
            created_at: "2026-10-21T01:00:00.000Z",
            model: "gpt-image-2",
            prompt: "原始商品图",
          },
        ],
      }),
    }),
  );
  await page.route("**/api/v1/image-assets/**/content*", (route) =>
    route.fulfill({ contentType: "image/svg+xml", body: svg }),
  );
  await page.route("**/api/v1/image-tasks", (route) =>
    route.fulfill({ json: apiFixture({ data: [] }) }),
  );
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/commerce/create");
  await page.getByRole("button", { name: "打开素材库", exact: true }).click();
  await page.getByRole("button", { name: "查看图片：原始商品图", exact: true }).click();
  const viewer = page.getByRole("dialog", { name: "图片预览", exact: true });
  await viewer.getByRole("button", { name: "局部编辑", exact: true }).click();
  await viewer.getByRole("button", { name: "添加区域", exact: true }).click();
  const prompt = viewer.getByRole("textbox", { name: "区域 1 修改说明", exact: true });
  await prompt.fill("背景换成浅灰");
  const exit = page.getByRole("dialog", { name: "退出局部编辑？", exact: true });

  // Escape asks before discarding the unsubmitted region.
  await page.keyboard.press("Escape");
  await expect(exit).toBeVisible();
  await expect(exit).toContainText("参考图将清空");
  await expect(viewer).toBeVisible();
  await exit.getByRole("button", { name: "取消", exact: true }).click();
  await expect(exit).toHaveCount(0);
  await expect(prompt).toHaveValue("背景换成浅灰");

  // The corner close action asks too, and confirming ends the viewer.
  await viewer.getByRole("button", { name: "关闭图片预览", exact: true }).click();
  await expect(exit).toBeVisible();
  await exit.getByRole("button", { name: "确认", exact: true }).click();
  await expect(viewer).toHaveCount(0);

  // Reopening starts from an empty edit session.
  await page.getByRole("button", { name: "查看图片：原始商品图", exact: true }).click();
  await viewer.getByRole("button", { name: "局部编辑", exact: true }).click();
  await expect(viewer.getByRole("textbox", { name: "区域 1 修改说明", exact: true })).toHaveCount(
    0,
  );
  await expect(viewer.getByRole("button", { name: "立即生成", exact: true })).toBeDisabled();
});

test("submitted repairs clear their draft and reopen without discard warnings while preserving results", async ({
  page,
}) => {
  await mockImageApi(page);
  const oldJobId = crypto.randomUUID();
  let latestJobId = oldJobId;
  const source = {
    id: sourceId,
    public_id: "P00000001",
    task_public_id: null,
    kind: "output",
    width: 1024,
    height: 1024,
    bytes: 1024,
    created_at: "2026-10-21T01:00:00Z",
    model: "gpt-image-2",
    prompt: "原始商品图",
  };
  let snapshot = {
    sourceAssetId: sourceId,
    width: 1024,
    height: 1024,
    regions: [
      { id: crypto.randomUUID(), x: 100, y: 100, width: 300, height: 300, prompt: "改成蓝色被子" },
    ],
  };
  const job = () => ({
    id: latestJobId,
    public_id: latestJobId === oldJobId ? "WREPAIR01" : "WREPAIR02",
    organization_id: crypto.randomUUID(),
    user_id: crypto.randomUUID(),
    model: "gpt-image-2",
    prompt: "局部修改",
    resolution: "1K",
    aspect_ratio: "1:1",
    requested_count: 1,
    status: "succeeded",
    created_at: "2026-10-22T01:00:00Z",
    completed_at: "2026-10-22T01:00:30Z",
    input: {
      model: "gpt-image-2",
      prompt: "局部修改",
      referenceAssetIds: [sourceId],
      localEdit: snapshot,
    },
    items: [
      {
        id: crypto.randomUUID(),
        position: 0,
        status: "succeeded",
        output_asset_id: outputId,
        output_public_id: "P00000002",
        error_code: null,
        width: 1024,
        height: 1024,
        worker_id: "fixture",
      },
    ],
  });
  await page.route("**/api/v1/image-assets?*", (route) =>
    route.fulfill({ json: apiFixture({ data: [source] }) }),
  );
  await page.route("**/api/v1/image-assets/**/content*", (route) =>
    route.fulfill({ contentType: "image/svg+xml", body: svg }),
  );
  await page.route(`**/api/v1/image-assets/${sourceId}/latest-edit`, (route) =>
    route.fulfill({ json: apiFixture({ job: job() }) }),
  );
  await page.route("**/api/v1/image-tasks/*", (route) =>
    route.fulfill({ json: apiFixture(job()) }),
  );
  await page.route("**/api/v1/image-tasks", (route) => {
    if (route.request().method() !== "POST")
      return route.fulfill({ json: apiFixture({ data: [] }) });
    const request = route.request().postDataJSON();
    snapshot = request.localEdit;
    expect(snapshot.sourceAssetId).toBe(sourceId);
    latestJobId = jobId;
    return route.fulfill({ status: 202, json: apiFixture({ id: latestJobId, replayed: false }) });
  });
  const openEditorFromLibrary = async () => {
    await page.getByRole("button", { name: "查看图片：原始商品图", exact: true }).click();
    await page.getByRole("button", { name: "局部编辑", exact: true }).click();
  };
  const openEditor = async () => {
    await page.getByRole("button", { name: "打开素材库", exact: true }).click();
    await openEditorFromLibrary();
  };
  await page.goto("/commerce/create");
  await openEditor();
  const viewer = page.getByRole("dialog", { name: "图片预览", exact: true });
  const prompt = viewer.getByRole("textbox", { name: "区域 1 修改说明", exact: true });
  const notices = page.locator(".toast-region--bottom-end .toast");
  await expect(prompt).toHaveCount(0);
  await expect(viewer.getByRole("button", { name: "查看修改版", exact: true })).toBeVisible();
  await expect(notices).toHaveCount(0);
  await viewer.getByRole("button", { name: "添加区域", exact: true }).click();
  await prompt.fill("改成绿色被子");
  await viewer.getByRole("button", { name: "立即生成", exact: true }).click();
  await expect.poll(() => latestJobId).toBe(jobId);
  await expect(prompt).toHaveCount(0);
  await expect(viewer.getByRole("button", { name: "立即生成", exact: true })).toBeDisabled();
  await expect(notices).toHaveText("修改版已生成");
  await viewer.getByRole("button", { name: "关闭图片预览", exact: true }).click();
  await expect(viewer).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "退出局部编辑？", exact: true })).toHaveCount(0);
  const viewEdited = viewer.getByRole("button", { name: "查看修改版", exact: true });
  await openEditorFromLibrary();
  await expect(viewEdited).toBeVisible();
  await expect(notices).toHaveCount(0);
  await page.reload();
  await openEditor();
  await expect(prompt).toHaveCount(0);
  await expect(viewEdited).toBeVisible();
  await expect(notices).toHaveCount(0);
  await viewEdited.click();
  await expect(viewer).toHaveCount(0);
  await expect(page.locator(`#job-${jobId}`)).toContainText("WREPAIR02");
});
