import { cloudflareImages } from "@lycoboai/storage/cloudflare";
import { ImageValidationError } from "@lycoboai/storage/core";
import {
  logoCacheControl,
  logoName,
  logoPrefix,
  logoTypes,
  type ModelLogoStorage,
  maxLogoBytes,
} from "./logo-contract";

type LogoBindings = Pick<AdminEnv, "IMAGES" | "MODEL_LOGOS" | "ADMIN_PUBLIC_WEB_URL">;

/** 验证并缩小模型 Logo，写入仅用于公开品牌素材的桶。 */
export function cloudflareModelLogoStorage(env: LogoBindings): ModelLogoStorage {
  const codec = cloudflareImages(env.IMAGES);
  const base = new URL(logoPrefix, env.ADMIN_PUBLIC_WEB_URL).href;
  return {
    accepts: (url) => url.startsWith(base) && logoName.test(url.slice(base.length)),
    async upload(file) {
      if (!logoTypes.has(file.type) || file.size === 0 || file.size > maxLogoBytes)
        throw new Error("INVALID_MODEL_LOGO");
      const bytes = new Uint8Array(await file.arrayBuffer());
      const output = await encodeLogo(codec, bytes);
      const name = `${crypto.randomUUID()}.webp`;
      try {
        await env.MODEL_LOGOS.put(`${logoPrefix.slice(1)}${name}`, output, {
          httpMetadata: { contentType: "image/webp", cacheControl: logoCacheControl },
        });
      } catch {
        throw new Error("MODEL_LOGO_STORAGE_UNAVAILABLE");
      }
      return `${base}${name}`;
    },
  };
}

async function encodeLogo(codec: ReturnType<typeof cloudflareImages>, bytes: Uint8Array) {
  try {
    const metadata = await codec.info(bytes);
    if (metadata.width > 4096 || metadata.height > 4096) throw new Error("INVALID_MODEL_LOGO");
    return await codec.encode(bytes, 256, 256, "image/webp", 85);
  } catch (error) {
    if (error instanceof ImageValidationError) throw new Error("INVALID_MODEL_LOGO");
    throw error;
  }
}

/** 公开读取已重新编码的模型 Logo，限制方法与对象路径。 */
export async function serveModelLogo(
  request: Request,
  bucket: AdminEnv["MODEL_LOGOS"],
  path: string,
) {
  if (!["GET", "HEAD"].includes(request.method))
    return new Response(null, { status: 405, headers: { Allow: "GET, HEAD" } });
  if (!logoName.test(path.slice(logoPrefix.length))) return new Response(null, { status: 404 });
  const key = path.slice(1);
  if (request.method === "HEAD") {
    const object = await bucket.head(key);
    return object ? logoResponse(object.size, null) : new Response(null, { status: 404 });
  }
  const object = await bucket.get(key);
  return object ? logoResponse(object.size, object.body) : new Response(null, { status: 404 });
}

function logoResponse(size: number, body: ReadableStream | null) {
  return new Response(body, {
    headers: {
      "Content-Type": "image/webp",
      "Content-Length": String(size),
      "Cache-Control": logoCacheControl,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
