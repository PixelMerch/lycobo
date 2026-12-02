import { expect, it } from "vitest";
import { displayDefaults, parseDisplay } from "../../src/web/features/preferences/schema.js";

it("validates persisted display preferences and keeps false switches", () => {
  expect(
    parseDisplay(
      JSON.stringify({
        layout: "top",
        content: "fixed",
        tabs: false,
        breadcrumb: false,
        animation: "fade",
        animations: false,
        shortcuts: false,
        progress: false,
        pageLoading: false,
      }),
    ),
  ).toEqual({
    radius: 0.5,
    layout: "top",
    content: "fixed",
    tabs: false,
    breadcrumb: false,
    animation: "fade",
    animations: false,
    shortcuts: false,
    progress: false,
    pageLoading: false,
  });
});
it("rejects malformed and unsupported saved preferences", () => {
  for (const input of [
    null,
    "invalid",
    "[]",
    '{"layout":"invented","content":"narrow","tabs":"false","animation":"unsafe"}',
  ])
    expect(parseDisplay(input)).toEqual(displayDefaults);
});

it("restores every page motion preset and migrates legacy saved choices", () => {
  for (const animation of ["slide", "fade", "slide-up", "slide-down", "scale", "zoom", "none"]) {
    expect(parseDisplay(JSON.stringify({ animation })).animation).toBe(animation);
  }
  expect(parseDisplay('{"animation":"invented"}').animation).toBe("slide");
});

it("persists supported control radii and rejects invalid saved values", () => {
  for (const radius of [0, 0.25, 0.5, 0.75, 1])
    expect(parseDisplay(JSON.stringify({ radius })).radius).toBe(radius);
  for (const radius of [-1, 2, 0.3, "0.5", null, false])
    expect(parseDisplay(JSON.stringify({ radius })).radius).toBe(0.5);
});
