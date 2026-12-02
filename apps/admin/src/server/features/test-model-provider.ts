import { openProviderKey } from "./provider-secrets.js";

/** 查询保存的中转站模型列表，保留状态和耗时供后台排查。 */
export async function testModelProvider(
  provider: { origin: string; ciphertext: string },
  secret: string,
  request: typeof fetch,
) {
  const start = Date.now();
  try {
    const r = await request(new URL("/v1/models", provider.origin), {
      redirect: "manual",
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: `Bearer ${await openProviderKey(provider.ciphertext, secret)}`,
      },
    });
    await r.body?.cancel();
    return {
      reachable: r.ok,
      httpStatus: r.status,
      latencyMs: Date.now() - start,
      generationVerified: false,
    };
  } catch {
    return {
      reachable: false,
      httpStatus: null,
      latencyMs: Date.now() - start,
      generationVerified: false,
    };
  }
}
