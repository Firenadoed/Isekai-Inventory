import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // public/ is served statically per-request and never needs HMR;
    // watching it crashes this machine's Vite watcher (EBUSY) when
    // many asset files are added under public/assets/.
    watch: { ignored: ["**/public/**"] },
  },
});
