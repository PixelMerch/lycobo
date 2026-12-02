import { once } from "node:events";
import { createServer } from "node:http";
import { DeleteObjectCommand, S3Client } from "@aws-sdk/client-s3";
import sharp from "sharp";
import { expect, it } from "vitest";
import { createModelLogoStorage } from "../src/server/features/model-logo-storage.js";

it("validates and re-encodes logos before S3 upload, retaining only an owned URL", async () => {
  let received: Buffer | undefined;
  let contentType: string | undefined;
  const server = createServer(async (request, response) => {
    const chunks: Buffer[] = [];
    for await (const chunk of request) chunks.push(Buffer.from(chunk));
    received = Buffer.concat(chunks);
    contentType = request.headers["content-type"];
    response.setHeader("ETag", '"fixture"');
    response.end();
  }).listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("TEST_ADDRESS_REQUIRED");
    const store = createModelLogoStorage({
      S3_ENDPOINT: `http://127.0.0.1:${address.port}`,
      S3_BUCKET: "logos",
      S3_PUBLIC_BASE_URL: "https://cdn.example.com/logos",
      S3_ACCESS_KEY_ID: "fixture-key",
      S3_SECRET_ACCESS_KEY: "fixture-secret",
    });
    if (!store) throw new Error("TEST_STORAGE_REQUIRED");
    const png = await sharp({
      create: { width: 512, height: 512, channels: 4, background: "blue" },
    })
      .png()
      .toBuffer();
    const url = await store.upload(
      new File([new Uint8Array(png)], "logo.png", { type: "image/png" }),
    );
    expect(url).toMatch(/^https:\/\/cdn.example.com\/logos\/model-logos\/[a-f0-9-]+\.webp$/);
    expect(store.accepts(url)).toBe(true);
    expect(store.accepts(`${url}?signature=not-durable`)).toBe(false);
    expect(store.accepts("https://other.example.com/logo.webp")).toBe(false);
    expect(contentType).toBe("image/webp");
    expect((await sharp(received).metadata()).width).toBe(256);
    await expect(
      store.upload(new File(["<svg/>"], "logo.svg", { type: "image/svg+xml" })),
    ).rejects.toThrow("INVALID_MODEL_LOGO");
    await expect(
      store.upload(new File(["not an image"], "fake.png", { type: "image/png" })),
    ).rejects.toThrow("INVALID_MODEL_LOGO");
    await expect(
      store.upload(
        new File([new Uint8Array(2 * 1024 * 1024 + 1)], "big.png", {
          type: "image/png",
        }),
      ),
    ).rejects.toThrow("INVALID_MODEL_LOGO");
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});

it.skipIf(process.env.ALLOW_LOCAL_S3_INTEGRATION !== "true")(
  "uploads a logo through the same S3 contract to local Docker and cleans up only its fixture",
  async () => {
    const env = {
      S3_ENDPOINT: "http://127.0.0.1:9002",
      S3_BUCKET: "model-logos",
      S3_PUBLIC_BASE_URL: "http://127.0.0.1:9002/model-logos",
      S3_ACCESS_KEY_ID: "local-logo-dev",
      S3_SECRET_ACCESS_KEY: "local-logo-dev-only",
      S3_FORCE_PATH_STYLE: "true",
      S3_REQUEST_TIMEOUT_MS: "5000",
    };
    const store = createModelLogoStorage(env);
    if (!store) throw new Error("TEST_STORAGE_REQUIRED");
    const client = new S3Client({
      endpoint: env.S3_ENDPOINT,
      region: "us-east-1",
      forcePathStyle: true,
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY_ID,
        secretAccessKey: env.S3_SECRET_ACCESS_KEY,
      },
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
      maxAttempts: 2,
    });
    let key: string | undefined;
    try {
      const png = await sharp({
        create: { width: 32, height: 32, channels: 3, background: "blue" },
      })
        .png()
        .toBuffer();
      const url = await store.upload(
        new File([new Uint8Array(png)], "fixture.png", { type: "image/png" }),
      );
      key = new URL(url).pathname.slice(`/${env.S3_BUCKET}/`.length);
      expect(store.accepts(url)).toBe(true);
      const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
      expect(response.status).toBe(200);
      expect(response.headers.get("content-type")).toBe("image/webp");
      expect((await sharp(Buffer.from(await response.arrayBuffer())).metadata()).width).toBe(32);
    } finally {
      if (key)
        await client.send(new DeleteObjectCommand({ Bucket: env.S3_BUCKET, Key: key }), {
          abortSignal: AbortSignal.timeout(5000),
        });
      client.destroy();
    }
  },
  15000,
);
