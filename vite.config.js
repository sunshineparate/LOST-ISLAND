import { defineConfig } from "vite";

export default defineConfig({
  // Relative base so the built game works on GitHub Pages
  // (project subpath) and on Render (root path) alike.
  base: "./",
});
