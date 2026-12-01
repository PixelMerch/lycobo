import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import sharp from "sharp";
import {
  logoCacheControl,
  logoName,
  logoTypes,
  type ModelLogoStorage,
  maxLogoBytes,
} from "./logo-contract.js";
import { readS3Config } from "./s3-config.js";

/** 为本地开发验证并保存品牌 Logo。 */
export function createModelLogoStorage(
  env: Parameters<typeof readS3Config>[0],
): ModelLogoStorage | undefined {
  const config = readS3Config(env);
  if (!config) return;
  if (!config.S3_PUBLIC_BASE_URL) throw new Error("S3_PUBLIC_BASE_URL_REQUIRED");
  const base = `${config.S3_PUBLIC_BASE_URL.replace(/\/$/, "")}/model-logos/`;
  const client = new S3Client({
    endpoint: config.S3_ENDPOINT,
    region: config.S3_REGION,
    forcePathStyle: config.S3_FORCE_PATH_STYLE,
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
    credentials: {
      accessKeyId: config.S3_ACCESS_KEY_ID,
      secretAccessKey: config.S3_SECRET_ACCESS_KEY,
      ...(config.S3_SESSION_TOKEN ? { sessionToken: config.S3_SESSION_TOKEN } : {}),
    },
    maxAttempts: 2,
  });
  return {
    accepts: (url) => url.startsWith(base) && logoName.test(url.slice(base.length)),
    async upload(file) {
      if (!logoTypes.has(file.type) || file.size === 0 || file.size > maxLogoBytes)
        throw new Error("INVALID_MODEL_LOGO");
      let body: Buffer;
      try {
        const source = sharp(Buffer.from(await file.arrayBuffer()), {
          limitInputPixels: 4096 * 4096,
          animated: false,
        });
        const metadata = await source.metadata();
        if (
          (metadata.width ?? 0) > 4096 ||
          (metadata.height ?? 0) > 4096 ||
          !metadata.format ||
          !["png", "jpeg", "webp"].includes(metadata.format) ||
          (metadata.pages ?? 1) > 1
        )
          throw new Error("INVALID_MODEL_LOGO");
        body = await source
          .rotate()
          .resize(256, 256, { fit: "inside", withoutEnlargement: true })
          .webp({ quality: 85 })
          .toBuffer();
      } catch {
        throw new Error("INVALID_MODEL_LOGO");
      }
      const name = `${crypto.randomUUID()}.webp`;
      try {
        await client.send(
          new PutObjectCommand({
            Bucket: config.S3_BUCKET,
            Key: `model-logos/${name}`,
            Body: body,
            ContentType: "image/webp",
            CacheControl: logoCacheControl,
          }),
          { abortSignal: AbortSignal.timeout(config.S3_REQUEST_TIMEOUT_MS) },
        );
      } catch {
        throw new Error("MODEL_LOGO_STORAGE_UNAVAILABLE");
      }
      return `${base}${name}`;
    },
  };
}
