import { type ImageResolution, imageGenerationInputSchema } from "@lycoboai/contracts";
import { create } from "zustand";
import type { ReferenceImage } from "../../generation/studio-state";

export type RepairRegion = {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  prompt: string;
  references?: ReferenceImage[];
};
export type RepairDraft = { regions: RepairRegion[]; jobId?: string };
const empty: RepairDraft = { regions: [] };
/** Drafts are session-only and separated by authenticated identity and source asset. */
export function repairDraftKey(
  identity: { organizationId: string; userId: string } | null | undefined,
  sourceId: string,
) {
  return `${identity?.organizationId}:${identity?.userId}:${sourceId}`;
}
export const useRepairDrafts = create<{
  drafts: Record<string, RepairDraft>;
  update: (key: string, patch: Partial<RepairDraft>) => void;
  clear: (key: string) => void;
}>((set) => ({
  drafts: {},
  update: (key, patch) =>
    set((state) => ({
      drafts: { ...state.drafts, [key]: { ...(state.drafts[key] ?? empty), ...patch } },
    })),
  clear: (key) =>
    set((state) => {
      const entry = state.drafts[key];
      if (!entry) return state;
      const drafts = { ...state.drafts };
      // Submitted edits are restored from the server; discard only this session's work.
      delete drafts[key];
      return { drafts };
    }),
}));
export const emptyRepairDraft = empty;

export function constrainRegion(region: RepairRegion, width: number, height: number): RepairRegion {
  const w = Math.min(width, Math.max(1, region.width));
  const h = Math.min(height, Math.max(1, region.height));
  return {
    ...region,
    width: w,
    height: h,
    x: Math.max(0, Math.min(width - w, region.x)),
    y: Math.max(0, Math.min(height - h, region.y)),
  };
}

function repairResolution(edge: number): ImageResolution {
  if (edge <= 1254) return "1.5K";
  return edge <= 2048 ? "2K" : "4K";
}

export function repairOutput(
  width: number,
  height: number,
): { ratio: string; resolution: ImageResolution } {
  const ratios = imageGenerationInputSchema.shape.aspectRatio.unwrap().options;
  const ratio = ratios.reduce((best, candidate) => {
    const distance = (value: string) => {
      const [w = 1, h = 1] = value.split(":").map(Number);
      return Math.abs(Math.log(w / h / (width / height)));
    };
    return distance(candidate) < distance(best) ? candidate : best;
  });
  return {
    ratio,
    resolution: repairResolution(Math.max(width, height)),
  };
}

/** 生成区域说明和对应的参考图列表，同一历史素材在多个区域复用时只发送一次。 */
export function buildRepairInput(regions: RepairRegion[], width: number, height: number) {
  const references: ReferenceImage[] = [];
  const positions = new Map<string, number>();
  function inputPosition(image: ReferenceImage) {
    const key = image.assetId ?? image.id;
    const existing = positions.get(key);
    if (existing !== undefined) return existing;
    references.push(image);
    // 生成请求的第 1 张固定为原图，补充参考图从第 2 张起编号。
    const position = references.length + 1;
    positions.set(key, position);
    return position;
  }
  const instructions = regions.flatMap((region, index) => [
    `区域 ${index + 1}：左上角 (${Math.round(region.x)}, ${Math.round(region.y)})，宽 ${Math.round(region.width)}，高 ${Math.round(region.height)}。修改要求：${region.prompt.trim()}`,
    ...(region.references ?? []).map(
      (image, referenceIndex) =>
        `区域 ${index + 1} 的参考图${referenceIndex + 1}（@图片${referenceIndex + 1}）是第${inputPosition(image)}张图片。`,
    ),
  ]);
  const prompt = [
    "第1张图片（原图）是唯一编辑底图。输出一张保持原图画幅和构图的完整图片。",
    "只修改框选范围内被明确指定的对象或表面。保持选区外全部内容和选区内其他对象原样。",
    ...(references.length
      ? [
          "其余图片仅供各自区域参考。只提取该区域要求的图案、颜色、材质或元素，不要移入参考图的背景、构图或无关物品。",
          "区域说明中的 @图片编号只按该区域的参考图映射解释。",
        ]
      : []),
    "选区边缘与原图自然衔接。在物体表面添加图案时，让图案随原表面的透视、褶皱、纹理和光影贴合，保留物体的轮廓和位置。",
    `原图尺寸为 ${width}×${height}，坐标原点在左上角，x 向右、y 向下，单位为原图像素。不要绘制选框、编号或批注文字。`,
    ...instructions,
  ].join("\n");
  return { references, prompt };
}
