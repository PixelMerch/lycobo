import { z } from "zod";
export const categorySchema = z.enum(["image", "music", "video"]);
export const settingsSchema = z.object({
  encryptionReady: z.boolean(),
  providers: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      origin: z.string(),
      website_url: z.url().nullable(),
      adapter: z.string(),
      enabled: z.boolean(),
      key_configured: z.boolean(),
      key_preview: z.string().nullable().optional(),
    }),
  ),
  catalog: z.array(
    z.object({
      id: z.string(),
      code: z.string(),
      provider_id: z.string().nullable(),
      upstream_model: z.string(),
      logo_url: z.url().nullable(),
      description: z.string().default(""),
      capability_summary: z.string().default(""),
      sort_order: z.number().default(0),
      name: z.string(),
      category: categorySchema,
      enabled: z.boolean(),
    }),
  ),
  channels: z.array(
    z.object({
      id: z.string(),
      provider_id: z.string(),
      key_id: z.string().nullable(),
      name: z.string(),
      model: z.string(),
      enabled: z.boolean(),
      settings: z.object({
        upstreamModel: z.string(),
        adapter: z
          .enum(["openai-images", "fluxport-images", "gemini-native"])
          .nullable()
          .optional(),
      }),
    }),
  ),
  routes: z.array(z.object({ tool: z.string(), model: z.string(), channel_id: z.string() })),
});
export type Settings = z.infer<typeof settingsSchema>;
/** 显示后台列表查询错误和重试操作。 */
export class ManagementError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}
/** 发送同源的后台 API 请求并处理响应。 */
export async function managementRequest(path: string, body?: unknown) {
  const response = await fetch(`/api/${path}`, {
    credentials: "same-origin",
    method: body === undefined ? "GET" : "POST",
    headers: { "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(20000),
  });
  const result = z.object({ message: z.string(), data: z.unknown() }).parse(await response.json());
  if (!response.ok) throw new ManagementError(result.message, response.status);
  return result.data;
}
