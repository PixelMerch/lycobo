---

name: lycobo-image
description: 用 Lycobo MCP 提交单图、套图或定时生图任务并返回编号。按需准备参考图或自动下载。
---

# Lycobo 生图

在执行端添加 Lycobo HTTP MCP 连接器并保存 `Authorization: Bearer <生图 Key>`。豆包请选择已配置该连接器的本地电脑。只调用当前任务实际列出的 Lycobo 工具。缺少工具或 `aspectRatio` 时暂停，请用户启用或刷新连接器。工具名不可作为本地命令运行。

## 提交

- 单图用 `generate_image`，传 `prompt`、`resolution`、`aspectRatio` 和 UUID `requestId`。
- 套图每套调用一次 `generate_image_set`，用 `title` 和 `images: [{title, prompt}]` 替换 `prompt`。每套 1–20 张，共用比例、分辨率和最多 5 张参考图。
- 分辨率默认 `1.5K`，也支持 `2K`、`4K`。显式传入 `aspectRatio`，优先采用指定比例，其次按用途选择，默认 `1:1`。有参考图时按 [本地参考图](references/local-images.md) 准备 `referenceAssetIds`。
- 新任务用新 UUID。仅在受理状态不明时，以原 `requestId` 和原参数重试。遇到限流按服务端间隔等待。

## 回执与定时

工具回执的文本 JSON 含 `id` 即已受理。回复「已提交」，用 `historyUrl` 链接 `publicId`。多套汇总受理数、套名和编号，说明未受理原因。比例不符时注明实际比例。用户要求下载时登记 [自动下载](references/downloads.md)，否则结束。

定时任务沿用约定的频率、时区、选图和生图参数。设置时说明按张扣积分，每次触发使用新 UUID。
