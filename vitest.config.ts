import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    include: [
      "apps/**/src/**/*.test.ts",
      "packages/**/src/**/*.test.ts",
      "scripts/**/*.test.mjs",
      "apps/admin/tests/**/*.test.ts",
    ],
    environment: "node",
    clearMocks: true,
    restoreMocks: true,
  },
});
