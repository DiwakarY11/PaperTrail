import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3281";
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  timeout: 45000,
  use: {
    baseURL,
    channel: process.env.PW_CHANNEL,
    viewport: { width: 1440, height: 960 },
    trace: "retain-on-failure",
  },
  webServer: {
    command: "tsx tests/server.ts",
    url: baseURL,
    timeout: 120000,
    reuseExistingServer: false,
  },
});
