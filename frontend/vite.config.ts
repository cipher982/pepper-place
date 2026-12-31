import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

const publicUrl = process.env.PUBLIC_URL;
const base = publicUrl ? (publicUrl.endsWith("/") ? publicUrl : `${publicUrl}/`) : "/";
const photosDir = fileURLToPath(new URL("../photos", import.meta.url));

const CONTENT_TYPES: Record<string, string> = {
  ".json": "application/json",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
};

function localPhotos(): Plugin {
  return {
    name: "local-photos",
    configureServer(server) {
      const prefixes = new Set([`${base}photos/`, "/photos/"]);
      server.middlewares.use((req, res, next) => {
        const pathname = decodeURIComponent((req.url ?? "").split("?")[0]);
        const prefix = [...prefixes].find((candidate) => pathname.startsWith(candidate));
        if (!prefix) return next();

        const filePath = path.resolve(photosDir, pathname.slice(prefix.length));
        if (!filePath.startsWith(`${photosDir}${path.sep}`)) return next();
        if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
          res.statusCode = 404;
          res.end("Not found");
          return;
        }

        res.setHeader("Content-Type", CONTENT_TYPES[path.extname(filePath).toLowerCase()] ?? "application/octet-stream");
        if (path.basename(filePath) === "manifest.json") {
          res.setHeader("Cache-Control", "no-cache");
        }
        fs.createReadStream(filePath).pipe(res);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), localPhotos()],
  base,
  build: {
    outDir: "dist",
    assetsDir: "static",
    sourcemap: false,
  },
});
