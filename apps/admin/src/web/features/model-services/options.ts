export const categories = [
  { id: "image", name: "图片" },
  { id: "music", name: "音乐" },
  { id: "video", name: "视频" },
] as const;
export const tools = [
  { id: "create", name: "图片创作", category: "image" },
  { id: "textile-set", name: "家纺主图裂变", category: "image" },
  { id: "local-edit", name: "局部修改", category: "image" },
  { id: "music", name: "音乐生成", category: "music" },
  { id: "video", name: "视频生成", category: "video" },
] as const;
/** 返回模型分类的显示名。 */
export const categoryName = (id?: string) => categories.find((c) => c.id === id)?.name ?? "—";
