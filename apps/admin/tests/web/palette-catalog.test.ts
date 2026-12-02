import { expect, it } from "vitest";
import { accents, normalizeAccent } from "../../src/web/features/theme/palette-catalog.js";

it("migrates previous saved accents into official HeroUI themes", () => {
  expect(normalizeAccent("blue")).toBe("default");
  expect(normalizeAccent("cyan")).toBe("sky");
  expect(normalizeAccent("purple")).toBe("lavender");
  expect(normalizeAccent("green")).toBe("mint");
  expect(normalizeAccent("red")).toBe("netflix");
  expect(normalizeAccent("orange")).toBe("rabbit");
});
it("restores known themes and rejects unknown or inherited names", () => {
  expect(new Set(accents.map((item) => item.id)).size).toBe(11);
  for (const item of accents) expect(normalizeAccent(item.id)).toBe(item.id);
  for (const unknown of ["invalid", "constructor", "__proto__", ""])
    expect(normalizeAccent(unknown)).toBe("default");
});
