import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const publicUrl = process.env.PUBLIC_URL;
const base = publicUrl ? (publicUrl.endsWith("/") ? publicUrl : `${publicUrl}/`) : "/";

export default defineConfig({
  plugins: [react()],
  base,
  build: {
    outDir: "dist",
    assetsDir: "static",
    sourcemap: false,
  },
});
