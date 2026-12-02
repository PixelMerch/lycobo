import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: fileURLToPath(new URL("./src/web", import.meta.url)),
  build: { outDir: "../../dist", emptyOutDir: true },
  plugins: [react(), tailwindcss()],
  server: {
    port: 5174,
    strictPort: true,
    proxy: {
      "/api": process.env.ADMIN_API_PROXY_TARGET ?? "http://127.0.0.1:3001",
    },
    watch: process.env.ADMIN_WATCH_POLLING === "true" ? { usePolling: true, interval: 300 } : {},
  },
});
