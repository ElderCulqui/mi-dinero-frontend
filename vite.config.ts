import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

const hmrHost = process.env.VITE_HMR_HOST || "mi-dinero.homelab";
const proxyTarget = process.env.VITE_PROXY_TARGET || "http://mi_dinero_api_dev:3000";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: "0.0.0.0",
    port: 5173,
    hmr: {
      protocol: "ws",
      host: hmrHost,
      clientPort: 80,
    },
    watch: {
      usePolling: true,
    },
    allowedHosts: [
      "mi-dinero.homelab",
      "mi-dinero-dev.homelab",
      "100.66.71.24",
      "localhost",
    ],
    proxy: {
      "/api": {
        target: proxyTarget,
        changeOrigin: true,
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
