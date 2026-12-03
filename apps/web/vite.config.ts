import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const servePrivacy = (): Plugin => ({
  name: "serve-privacy",
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (req.url === "/privacy") req.url = "/privacy.html";
      next();
    });
  },
});

/** Variables of env/local.env, empty when the file is missing; the shell wins over the file. */
const readLocalEnv = (): Record<string, string | undefined> => {
  const file = fileURLToPath(new URL("../../env/local.env", import.meta.url));
  const fromFile = existsSync(file) ? parseEnv(readFileSync(file, "utf8")) : {};
  return { ...fromFile, ...process.env };
};

export default defineConfig(() => {
  const env = readLocalEnv();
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
