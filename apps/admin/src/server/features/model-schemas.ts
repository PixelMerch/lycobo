import { z } from "zod";

const imageResolutionSchema = z.enum(["1K", "2K", "4K"]);
export const modelCategorySchema = z.enum(["image", "music", "video"]);
const modelCode = z
  .string()
  .trim()
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,99}$/);
const upstreamModelSchema = z
  .string()
  .trim()
  .regex(/^[\w.\-:/]{1,160}$/);
export const catalogInputSchema = z.strictObject({
  code: modelCode.optional(),
  upstreamModel: upstreamModelSchema.optional(),
  name: z.string().trim().min(1).max(80),
  category: modelCategorySchema,
  logoUrl: z.url().max(2048).nullable().optional(),
  description: z.string().trim().max(160).optional(),
  capabilitySummary: z.string().trim().max(160).optional(),
  providerId: z.uuid().optional(),
  providerModels: z
    .array(
      z.strictObject({
        providerId: z.uuid(),
        upstreamModel: upstreamModelSchema,
      }),
    )
    .max(20)
    .refine(
      (rows) => new Set(rows.map((row) => row.providerId)).size === rows.length,
      "中转站不能重复",
    )
    .optional(),
  enabled: z.boolean(),
});
export const providerAdapterSchema = z.enum(["openai-images", "fluxport-images", "gemini-native"]);
export const providerModeSchema = z.enum(["sync", "async-preferred", "provider-default"]);
export const providerOriginSchema = z
  .url()
  .max(300)
  .refine((value) => {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      url.pathname === "/" &&
      !/^(localhost|.*\.localhost|.*\.local|[\d.]+|\[.*\])$/i.test(url.hostname)
    );
  }, "需要公网HTTPS源地址，不含路径、账号或查询参数");
export const providerInputSchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  origin: providerOriginSchema,
  websiteUrl: z
    .url()
    .max(2048)
    .refine((value) => {
      const url = new URL(value);
      return url.protocol === "https:" && !url.username && !url.password;
    }, "官网需为 HTTPS 地址且不含账号密码")
    .nullable()
    .optional(),
  adapter: providerAdapterSchema.default("openai-images"),
  enabled: z.boolean(),
  apiKey: z.string().trim().min(8).max(2048).optional(),
});
export const channelInputSchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  providerId: z.uuid(),
  model: modelCode,
  upstreamModel: upstreamModelSchema,
  adapter: providerAdapterSchema.nullable().optional(),
  upstreamModelsByResolution: z
    .strictObject({
      "1K": upstreamModelSchema.optional(),
      "2K": upstreamModelSchema.optional(),
      "4K": upstreamModelSchema.optional(),
    })
    .optional(),
  keyId: z.uuid().nullable().optional(),
  mode: providerModeSchema.optional(),
  enabled: z.boolean(),
  editsEnabled: z.boolean().optional(),
  resolutions: z.array(imageResolutionSchema).min(1).max(3).optional(),
  maxReferences: z.number().int().min(0).max(10).optional(),
  timeoutMs: z.number().int().min(5000).max(600000).optional(),
  taskTimeoutSeconds: z.number().int().min(60).max(7200).optional(),
  downloadOrigins: z.array(providerOriginSchema).max(8).optional(),
});
export const modelRouteInputSchema = z.strictObject({
  tool: z.enum(["create", "textile-set", "local-edit", "music", "video"]),
  model: modelCode,
  channelId: z.uuid(),
});

export const imageChannelSettingsSchema = channelInputSchema.omit({ keyId: true }).extend({
  mode: providerModeSchema.default("provider-default"),
  editsEnabled: z.boolean().default(false),
  resolutions: z.array(imageResolutionSchema).min(1).default(["1K"]),
  maxReferences: z.number().int().min(0).max(10).default(0),
  timeoutMs: z.number().int().min(5000).max(600000).default(60000),
  taskTimeoutSeconds: z.number().int().min(60).max(7200).default(1800),
  downloadOrigins: z.array(providerOriginSchema).max(8).default([]),
});

export const catalogOrderSchema = z.strictObject({
  ids: z
    .array(z.uuid())
    .min(1)
    .max(1000)
    .refine((ids) => new Set(ids).size === ids.length, "模型不能重复"),
});
