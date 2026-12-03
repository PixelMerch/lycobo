import { describe, expect, it } from "vitest";
import {
  buildRepairInput,
  constrainRegion,
  type RepairRegion,
  repairOutput,
} from "./local-repair-state";

const region: RepairRegion = {
  id: "one",
  x: 100,
  y: 200,
  width: 300,
  height: 400,
  prompt: "去掉脚袋",
};
describe("local repair image coordinates", () => {
  it("keeps moved and resized regions inside the original image", () => {
    expect(constrainRegion({ ...region, x: -40, y: 900, width: 1500 }, 1024, 1024)).toMatchObject({
      x: 0,
      y: 624,
      width: 1024,
      height: 400,
    });
    expect(constrainRegion({ ...region, width: -10, height: -20 }, 1024, 1024)).toMatchObject({
      width: 1,
      height: 1,
    });
  });
  it("pairs each instruction with its original pixel rectangle without drawing annotations", () => {
    const { prompt } = buildRepairInput(
      [region, { ...region, id: "two", x: 20, prompt: "修改标题" }],
      2048,
      1024,
    );
    expect(prompt).toContain("2048×1024");
    expect(prompt).toContain("区域 1：左上角 (100, 200)，宽 300，高 400。修改要求：去掉脚袋");
    expect(prompt).toContain("区域 2：左上角 (20, 200)，宽 300，高 400。修改要求：修改标题");
    expect(prompt).toContain("不要绘制选框、编号或批注文字");
  });
  it("uses the closest supported output ratio and source resolution tier", () => {
    expect(repairOutput(2048, 1024)).toEqual({ ratio: "2:1", resolution: "2K" });
    expect(repairOutput(1024, 768)).toEqual({ ratio: "4:3", resolution: "1.5K" });
    expect(repairOutput(4096, 4096)).toEqual({ ratio: "1:1", resolution: "4K" });
  });
  it("numbers references per area while mapping them to the actual input order", () => {
    const images = Array.from({ length: 5 }, (_, index) => ({
      id: String(index),
      src: "fixture",
      name: "fixture",
    }));
    const { prompt } = buildRepairInput(
      [
        { ...region, references: images.slice(0, 3) },
        { ...region, id: "two", references: images.slice(3), prompt: "袖口改成 @图片2 的材质" },
      ],
      1024,
      1024,
    );
    expect(prompt).toContain("第1张图片（原图）是唯一编辑底图");
    expect(prompt).toContain("区域 1 的参考图1（@图片1）是第2张图片");
    expect(prompt).toContain("区域 2 的参考图2（@图片2）是第6张图片");
    expect(prompt).toContain("袖口改成 @图片2 的材质");
  });
  it("reuses a saved reference across regions with independent mention numbers", () => {
    const saved = { id: "saved", assetId: "holiday", src: "thumb", name: "holiday" };
    const detail = { id: "detail", src: "local", name: "detail" };
    const { references, prompt } = buildRepairInput(
      [
        { ...region, references: [detail, saved], prompt: "杯身印上 @图片2 的图案" },
        {
          ...region,
          id: "two",
          references: [{ ...saved, id: "holiday" }],
          prompt: "用 @图片1 的颜色",
        },
      ],
      1254,
      1254,
    );
    expect(references).toEqual([detail, saved]);
    expect(prompt).toContain("区域 1 的参考图2（@图片2）是第3张图片");
    expect(prompt).toContain("区域 2 的参考图1（@图片1）是第3张图片");
  });
  it("keeps a pattern transfer on the selected original surface instead of copying the reference scene", () => {
    const { prompt } = buildRepairInput(
      [
        {
          ...region,
          prompt: "在被子表面加上 @图片1 的圣诞节图案",
          references: [{ id: "holiday", src: "fixture", name: "holiday" }],
        },
      ],
      1254,
      1254,
    );
    expect(prompt).toContain("第1张图片（原图）是唯一编辑底图");
    expect(prompt).toContain("只修改框选范围内被明确指定的对象或表面");
    expect(prompt).toContain("不要移入参考图的背景、构图或无关物品");
    expect(prompt).toContain("让图案随原表面的透视、褶皱、纹理和光影贴合");
    expect(prompt).toContain("在被子表面加上 @图片1 的圣诞节图案");
    expect(prompt).toContain("区域 1 的参考图1（@图片1）是第2张图片");
  });
});
