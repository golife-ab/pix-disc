import { defineConfig, devices } from "@playwright/test";

const PORT = 3456;
const baseURL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: "list",
  timeout: 60_000,
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    headless: true,
    trace: "on-first-retry",
  },
  webServer: {
    // Prefer `start` over `dev` so e2e does not fight an existing `next dev` lock on this checkout.
    command: `npx next build --webpack && npx next start -p ${PORT} -H 127.0.0.1`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
