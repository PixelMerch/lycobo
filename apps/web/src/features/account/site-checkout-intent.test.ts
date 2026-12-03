import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  checkoutRetryKey,
  claimSiteCheckoutIntent,
  rememberCheckoutLoginIntent,
  rememberSiteCheckoutIntent,
  resumeCheckoutLogin,
} from "./site-checkout-intent";

vi.mock("../../lib/public-site-url", () => ({ publicSiteOrigin: () => "https://lycobo.com" }));

const website = "https://lycobo.com/";
const id = "7ff011ae-673b-4ace-b521-999211fdc90e";
const quote = "offer:trial";
afterEach(() => vi.unstubAllGlobals());

beforeEach(() => {
  const storage = new Map<string, string>();
  vi.stubGlobal("sessionStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
});

it("redeems a homepage click once after returning from login", () => {
  rememberSiteCheckoutIntent(id, quote, website);
  rememberSiteCheckoutIntent(id, quote, "https://app.lycobo.com/zh-CN/login");
  expect(claimSiteCheckoutIntent(id, quote, quote)).toBe(true);
  rememberSiteCheckoutIntent(id, quote, website);
  expect(claimSiteCheckoutIntent(id, quote, quote)).toBe(false);
});

it("requires manual confirmation after a change to the price or pack", () => {
  rememberSiteCheckoutIntent(id, quote, website);
  expect(claimSiteCheckoutIntent(id, quote, "regular:trial")).toBe(false);
  expect(claimSiteCheckoutIntent(id, quote, quote)).toBe(false);
});

it.each([
  "",
  "https://lycobo.com.other.test",
  "https://app.lycobo.com",
  "https://checkout.creem.io",
])("does not auto-open checkout for a direct or unrelated link from %s", (source) => {
  rememberSiteCheckoutIntent(id, quote, source);
  expect(claimSiteCheckoutIntent(id, quote, quote)).toBe(false);
});

it("ignores invalid handoff data and keeps a tab's original quote", () => {
  rememberSiteCheckoutIntent("invalid", quote, website);
  expect(claimSiteCheckoutIntent("invalid", quote, quote)).toBe(false);
  rememberSiteCheckoutIntent(id, "invalid:trial", website);
  rememberSiteCheckoutIntent(id, quote, website);
  rememberSiteCheckoutIntent(id, "regular:trial", website);
  expect(claimSiteCheckoutIntent(id, "regular:trial", "regular:trial")).toBe(false);
  expect(claimSiteCheckoutIntent(id, quote, quote)).toBe(true);
});

it("posts the selected quote in the login tab once after any sign-in method", () => {
  const returnTo = `/zh-CN/checkout/buy?pack=trial&price=offer&intent=${id}`;
  const form = { append: vi.fn(), submit: vi.fn() };
  const document = {
    createElement: vi.fn((tag: string) => (tag === "form" ? form : {})),
    body: { append: vi.fn() },
  };
  vi.stubGlobal("document", document);
  rememberCheckoutLoginIntent(returnTo, website);
  expect(resumeCheckoutLogin(returnTo)).toBe(true);
  expect(document.body.append).toHaveBeenCalledWith(
    expect.objectContaining({
      method: "post",
      action: "/api/v1/wallet/checkout/start",
      hidden: true,
    }),
  );
  expect(form.append.mock.calls.map(([field]) => field)).toEqual([
    { type: "hidden", name: "locale", value: "zh-CN" },
    { type: "hidden", name: "key", value: id },
    { type: "hidden", name: "pack", value: quote },
  ]);
  expect(resumeCheckoutLogin(returnTo)).toBe(false);
  expect(form.submit).toHaveBeenCalledOnce();
});

it("keeps the failed request key for retries with the same quote only", () => {
  const params = new URLSearchParams({ failed: "1", intent: id });
  expect(checkoutRetryKey(params, quote, quote)).toBe(id);
  expect(checkoutRetryKey(params, quote, "regular:trial")).toBeUndefined();
  params.delete("failed");
  expect(checkoutRetryKey(params, quote, quote)).toBeUndefined();
});
