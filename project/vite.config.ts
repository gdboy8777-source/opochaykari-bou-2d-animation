import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// Builds a fully self-contained dist/index.html (player + all code inlined),
// matching the original deployed build. public/narration.wav is copied next to it.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  server: {
    allowedHosts: true,
  },
  build: {
    target: "es2020",
    outDir: "dist",
    assetsInlineLimit: 100000000,
  },
});
