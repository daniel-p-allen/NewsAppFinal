import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],

  server: {
    // Vite's own port. The Express server already listens on 3000, so the dev
    // server must not claim it too — the CRA setup did, which is defect D9.
    port: 5173,
    proxy: {
      // The newsletter form posts to a relative path; forward it to Express in
      // development. Replaces CRA's "proxy" field, which Vite does not read.
      "/subscribe": "http://localhost:3000",
    },
  },

  // Vitest shares this config, so components are compiled the same way in
  // tests as they are in the real build.
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: "./tests/setup.js",
    include: ["tests/**/*.test.jsx"],
  },
});
