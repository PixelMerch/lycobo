import { expect, it, vi } from "vitest";
import { checkoutService } from "./service";

const workspace = "https://app.lycobo.com";
const website = "https://lycobo.com";
const trustedOrigins = [workspace, website];

it.each([
  { key: "offer:trial", offset: 60_000, amount: 299, credits: 102, bonusCredits: 13 },
  { key: "regular:trial", offset: -60_000, amount: 449, credits: 102, bonusCredits: 11 },
  { key: "offer:starter", offset: 60_000, amount: 1999, credits: 700, bonusCredits: 114 },
  { key: "regular:starter", offset: -60_000, amount: 2999, credits: 700, bonusCredits: 70 },
  { key: "offer:catalog", offset: 60_000, amount: 3999, credits: 1480, bonusCredits: 280 },
  { key: "regular:catalog", offset: -60_000, amount: 5999, credits: 1480, bonusCredits: 148 },
  { key: "offer:production", offset: 60_000, amount: 5999, credits: 2540, bonusCredits: 562 },
  { key: "regular:production", offset: -60_000, amount: 8999, credits: 2540, bonusCredits: 254 },
  { key: "offer:bulk", offset: 60_000, amount: 9999, credits: 4800, bonusCredits: 1228 },
  { key: "regular:bulk", offset: -60_000, amount: 14999, credits: 4800, bonusCredits: 480 },
])("pins the actual delivery and local bonus for $key", async (pack) => {
  const customer = { customerId: "cust_fixture", accountId: "cca_fixture" };
  const orderId = crypto.randomUUID();
  const reference = { id: "ch_fixture", url: "https://checkout.creem.io/fixture" };
  const repository = {
    billingCustomer: vi.fn(async () => customer),
    billingEmail: vi.fn(async () => "fixture@example.com"),
    saveBillingCustomer: vi.fn(async () => customer),
    createBillingOrder: vi.fn(async () => ({ id: orderId, url: null, fresh: true })),
    saveBillingCheckout: vi.fn(async () => {}),
  };
  const provider = {
    id: "creem-test",
    customer: vi.fn(async () => customer),
    checkout: vi.fn(async () => reference),
  };
  const checkout = checkoutService(repository, provider, {
    products: JSON.stringify({ [pack.key]: "prod_fixture" }),
    offerEnd: new Date(Date.now() + pack.offset).toISOString(),
    successUrl: `${workspace}/`,
    trustedOrigins,
  });
  const scope = { userId: crypto.randomUUID(), organizationId: crypto.randomUUID() };
  const key = crypto.randomUUID();

  expect((await checkout.options(scope)).packs).toEqual([pack.key]);
  const returns = [
    { path: "/zh-CN/dashboard/commerce/create", origin: workspace, expected: workspace },
    { path: "/en#pricing", origin: website, expected: website },
    { path: "/en#pricing", origin: workspace, expected: workspace },
    { path: "/zh-CN#pricing", origin: "https://checkout.example", expected: workspace },
    { path: undefined, origin: undefined, expected: workspace },
  ];
  for (const { path, origin, expected } of returns) {
    expect(await checkout.checkout(scope, key, pack.key, path, origin)).toEqual({
      url: reference.url,
    });
    const target = path
      ? `${expected}/${path.startsWith("/zh-CN") ? "zh-CN" : "en"}/checkout/return?${new URLSearchParams({ flow: key, from: path })}`
      : `${expected}/`;
    expect(provider.checkout).toHaveBeenLastCalledWith(
      expect.objectContaining({ successUrl: target }),
    );
  }
  expect(repository.createBillingOrder).toHaveBeenCalledWith(
    scope,
    key,
    expect.objectContaining({
      amount: pack.amount,
      credits: pack.credits,
      bonusCredits: pack.bonusCredits,
    }),
  );
  expect(provider.checkout).toHaveBeenCalledWith(
    expect.objectContaining({
      orderId,
      amount: pack.amount,
      credits: pack.credits,
    }),
  );
});

it("rejects checkout without current workspace eligibility even for an existing customer", async () => {
  const customer = { customerId: "cust_fixture", accountId: "cca_fixture" };
  const repository = {
    billingCustomer: vi.fn(async () => customer),
    billingEmail: vi.fn(async () => null),
    saveBillingCustomer: vi.fn(),
    createBillingOrder: vi.fn(),
    saveBillingCheckout: vi.fn(),
  };
  const provider = { id: "creem-test", customer: vi.fn(), checkout: vi.fn() };
  const checkout = checkoutService(repository, provider, {
    products: JSON.stringify({ "offer:trial": "prod_fixture" }),
    offerEnd: new Date(Date.now() + 60_000).toISOString(),
    successUrl: `${workspace}/`,
    trustedOrigins,
  });
  const scope = { userId: crypto.randomUUID(), organizationId: crypto.randomUUID() };

  expect((await checkout.options(scope)).packs).toEqual([]);
  await expect(checkout.checkout(scope, crypto.randomUUID(), "offer:trial")).rejects.toMatchObject({
    code: "BILLING_UNAVAILABLE",
  });
  expect(repository.billingCustomer).not.toHaveBeenCalled();
  expect(repository.createBillingOrder).not.toHaveBeenCalled();
  expect(provider.checkout).not.toHaveBeenCalled();
});
