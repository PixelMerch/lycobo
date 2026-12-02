import { expect, it } from "vitest";
import { pageItems, parseJumpPage } from "../../src/web/features/access/pagination-window.js";

it("shows all numbers when there are at most five pages", () => {
  expect(pageItems(1, 1)).toEqual([1]);
  expect(pageItems(3, 5)).toEqual([1, 2, 3, 4, 5]);
});

it("keeps five numbers at the start, middle and end of a long list", () => {
  expect(pageItems(1, 75)).toEqual([1, 2, 3, 4, "gap-end", 75]);
  expect(pageItems(38, 75)).toEqual([1, "gap-start", 37, 38, 39, "gap-end", 75]);
  expect(pageItems(75, 75)).toEqual([1, "gap-start", 72, 73, 74, 75]);
});

it("keeps the current page and endpoints without duplicate or out-of-range numbers", () => {
  for (let pages = 1; pages <= 100; pages++) {
    for (let current = 1; current <= pages; current++) {
      const numbers = pageItems(current, pages).filter((item) => typeof item === "number");
      expect(numbers.length).toBeLessThanOrEqual(5);
      expect(numbers).toContain(current);
      expect(numbers[0]).toBe(1);
      expect(numbers.at(-1)).toBe(pages);
      expect(numbers).toEqual([...new Set(numbers)].sort((a, b) => a - b));
    }
  }
});

it("accepts only whole page numbers within the current page count", () => {
  expect(parseJumpPage(" 3 ", 75)).toBe(3);
  expect(parseJumpPage("075", 75)).toBe(75);
  expect(parseJumpPage("1", 1)).toBe(1);
  for (const invalid of [
    "",
    " ",
    "0",
    "-1",
    "76",
    "1.5",
    "1e1",
    "abc",
    "Infinity",
    "9007199254740993",
  ])
    expect(parseJumpPage(invalid, 75)).toBeNull();
});
