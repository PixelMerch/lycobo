import { creditPacks } from "@lycoboai/contracts";
import { creditPackDisplay } from "@lycoboai/site-content";
import { describe, expect, it } from "vitest";

describe("credit pack display", () => {
  it("keeps offer and regular checkout keys distinct even when their prices match", () => {
    const catalog = creditPackDisplay(creditPacks[2], "en", 2);
    const production = creditPackDisplay(creditPacks[3], "en", 2, true);
    expect(catalog.price).toBe(production.price);
    expect(catalog.checkoutKey).toBe("regular:catalog");
    expect(production.checkoutKey).toBe("offer:production");
  });

  it("compares each plan with Trial in the same pricing period", () => {
    const production = creditPacks[3];
    expect(creditPackDisplay(production, "en", 2, true).savingsPercent).toBe(26);
    expect(creditPackDisplay(production, "en", 2, false).savingsPercent).toBe(20);
    expect(creditPackDisplay(production, "en", 0).savingsPercent).toBeNull();
  });

  it("keeps USD prices and shows cheaper per-image estimates for larger offers", () => {
    const offers = creditPacks.map((pack) => creditPackDisplay(pack, "en", 2, true));
    expect(offers.map((pack) => pack.price)).toEqual([
      "$2.99",
      "$19.99",
      "$39.99",
      "$59.99",
      "$99.99",
    ]);
    expect(offers.map((pack) => pack.regularPrice)).toEqual([
      "$4.49",
      "$29.99",
      "$59.99",
      "$89.99",
      "$149.99",
    ]);
    expect(offers.map((pack) => pack.credits)).toEqual(["115", "814", "1,760", "3,102", "6,028"]);
    expect(offers.map((pack) => pack.bonus)).toEqual(["13", "114", "280", "562", "1,228"]);
    expect(offers.map((pack) => pack.images)).toEqual(["57", "407", "880", "1,551", "3,014"]);
    expect(offers.map((pack) => pack.cnyImageRate)).toEqual([
      "¥0.36",
      "¥0.33",
      "¥0.31",
      "¥0.26",
      "¥0.23",
    ]);
  });

  it("includes bonus credits after the offer ends", () => {
    const regular = creditPacks.map((pack) => creditPackDisplay(pack, "en", 2));
    expect(regular.map((pack) => pack.credits)).toEqual(["113", "770", "1,628", "2,794", "5,280"]);
    expect(regular.map((pack) => pack.bonus)).toEqual(["11", "70", "148", "254", "480"]);
  });
});
