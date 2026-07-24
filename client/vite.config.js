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
      // The client only ever uses relative paths. In development they are
      // forwarded to the Express process here; in the demo the same process
      // serves both the built client and the API, so the same paths work with
      // no proxy at all. That is what keeps a hard-coded host like D3's
      // http://localhost:8888 out of the bundle.
      "/api": "http://localhost:3000",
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
