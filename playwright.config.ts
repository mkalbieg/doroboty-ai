import { defineConfig, devices } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: "http://127.0.0.1:3106",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    // Rebuild without the analytics token so journeys never depend on a local .env.local
    // and keep asserting that the app makes no external requests.
    command: "npx vite build && npm run preview -- --port 3106",
    env: { VITE_POSTHOG_PROJECT_TOKEN: "" },
    timeout: 180_000,
    url: "http://127.0.0.1:3106",
    reuseExistingServer: false,
  },
});
