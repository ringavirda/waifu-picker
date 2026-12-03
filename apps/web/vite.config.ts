import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";

const servePrivacy = (): Plugin => ({
  name: "serve-privacy",
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url === "/privacy") req.url = "/privacy.html";
      next();
    });
  },
});

export default defineConfig(({ mode }) => {
  const env = loadEnv(
    mode,
    fileURLToPath(new URL("../..", import.meta.url)),
    "",
  );
  const api = `http://localhost:${env.PORT ?? 3000}`;
  return {
    plugins: [react(), tailwindcss(), servePrivacy()],
    server: {
      port: Number(env.WEB_PORT ?? 5173),
      strictPort: true,
      proxy: {
        "/api": { target: api, changeOrigin: false },
        "/socket.io": { target: api, ws: true },
        "/zzz": `http://localhost:${env.CACHE_PORT ?? 8081}`,
      },
    },
    build: {
      rollupOptions: {
        input: {
          main: fileURLToPath(new URL("index.html", import.meta.url)),
          privacy: fileURLToPath(new URL("privacy.html", import.meta.url)),
        },
      },
    },
  };
});
