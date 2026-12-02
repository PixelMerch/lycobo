import { afterEach, expect, it, vi } from "vitest";
import { selectedCheckoutUrl } from "./home-checkout";

const key = "offer:production";
const catalog = (packs: string[]) => Response.json({ packs, offerEnd: "2026-12-06T16:00:00Z" });
afterEach(() => vi.unstubAllGlobals());

it("preserves the selection for login and asks for confirmation when prices change", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 401 }))
    .mockResolvedValueOnce(catalog(["regular:production"]));
  vi.stubGlobal("fetch", fetcher);
  expect(await selectedCheckoutUrl(key, "en", new Map())).toBeUndefined();
  expect(await selectedCheckoutUrl(key, "en", new Map())).toBeUndefined();
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it("keeps an unavailable pack on the homepage without creating an order", async () => {
  const fetcher = vi.fn().mockResolvedValueOnce(catalog(["offer:trial"]));
  vi.stubGlobal("fetch", fetcher);
  await expect(selectedCheckoutUrl(key, "en", new Map())).rejects.toThrow();
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it("uses the chosen pack and reuses the order key after a lost response", async () => {
  const url = "https://checkout.example.test/fixture";
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(catalog([key]))
    .mockRejectedValueOnce(new TypeError())
    .mockResolvedValueOnce(catalog([key]))
    .mockResolvedValueOnce(Response.json({ url }));
  vi.stubGlobal("fetch", fetcher);
  const keys = new Map<string, string>();
  await expect(selectedCheckoutUrl(key, "zh-CN", keys)).rejects.toThrow();
  expect(await selectedCheckoutUrl(key, "zh-CN", keys)).toBe(url);
  const body = JSON.parse(fetcher.mock.calls[1]?.[1].body);
  expect(body).toEqual({ pack: key, key: expect.any(String), returnTo: "/zh-CN#pricing" });
  expect(fetcher.mock.calls[3]?.[1].body).toBe(fetcher.mock.calls[1]?.[1].body);
});
