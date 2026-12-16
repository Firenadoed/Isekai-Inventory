import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // public/ is served statically per-request and never needs HMR;
    // watching it crashes this machine's Vite watcher (EBUSY) when
    // many asset files are added under public/assets/. Root-level
    // asset-pack zips crash the watcher the same way when dropped in.
    watch: { ignored: ["**/public/**", "**/*.zip"] },
  },
});
