import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  timeout: 30000,
  use: {
    baseURL: "http://127.0.0.1:4173",
    browserName: "chromium",
    serviceWorkers: "block",
    viewport: { width: 1440, height: 757 },
  },
  webServer: {
    command: "bun run build && bunx vite preview --host 127.0.0.1 --port 4173 --strictPort",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: false,
    env: {
      PUBLIC_URL: "",
      VITE_S3_ENDPOINT: "api.files.drose.io",
      VITE_S3_BUCKET: "pepper-photos",
    },
  },
});
