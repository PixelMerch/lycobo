import { sitePhotoUrl } from "@lycoboai/site-content";
import { publicImageUrl } from "../../lib/public-image-url";
import type { CommerceToolId } from "../commerce/commerce-tools";

/** 创作表单使用的功能封面，菜单可选用同张照片的紧凑裁切。 */
export const workspaceToolHeroImages = {
  create: sitePhotoUrl("/workspace-covers/main-image-citron.webp"),
  variation: publicImageUrl("/studio/tool-heroes/image-set-backpack.webp"),
  replica: publicImageUrl("/studio/tool-heroes/style-match-headphones.webp"),
  textile: publicImageUrl("/landing/comforter-studio.webp"),
} as const satisfies Record<CommerceToolId, string>;

type ToolCategory = {
  label: "productImages" | "categoryTools";
  sections: readonly {
    heading: "listingImages" | "photography" | "textiles";
    entries: readonly { tool: CommerceToolId; preview: string }[];
  }[];
};

/** 首页和工作区共用的可用工具目录，类别只随已接通的工具扩展。 */
export const workspaceToolCategories = [
  {
    label: "productImages",
    sections: [
      {
        heading: "listingImages",
        entries: [
          {
            tool: "create",
            preview: sitePhotoUrl("/workspace-covers/main-image-citron-thumb.webp"),
          },
          { tool: "variation", preview: workspaceToolHeroImages.variation },
        ],
      },
      {
        heading: "photography",
        entries: [{ tool: "replica", preview: workspaceToolHeroImages.replica }],
      },
    ],
  },
  {
    label: "categoryTools",
    sections: [
      {
        heading: "textiles",
        entries: [{ tool: "textile", preview: workspaceToolHeroImages.textile }],
      },
    ],
  },
] as const satisfies readonly ToolCategory[];

/** 单个导航类别及其分组。 */
export type WorkspaceToolCategory = ToolCategory;
