import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";

const PORT = 3456;
const baseURL = `http://127.0.0.1:${PORT}`;

/** Load NEXT_PUBLIC_* from .env.local then .env.example so e2e builds get FIREBASE RUM. */
function loadFirebaseEnvFiles(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const name of [".env.local", ".env.example"] as const) {
    const path = resolve(process.cwd(), name);
    if (!existsSync(path)) continue;
    for (const line of readFileSync(path, "utf8").split("\n")) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eq = trimmed.indexOf("=");
      if (eq < 0) continue;
      const key = trimmed.slice(0, eq).trim();
      const value = trimmed.slice(eq + 1).trim();
      if (!key.startsWith("NEXT_PUBLIC_FIREBASE_")) continue;
      if (process.env[key] || out[key]) continue;
      out[key] = value;
    }
  }
  return out;
}

const firebaseEnv = loadFirebaseEnvFiles();
for (const [key, value] of Object.entries(firebaseEnv)) {
  if (!process.env[key]) process.env[key] = value;
}

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: 1,
  reporter: "list",
  timeout: 90_000,
  use: {
    ...devices["Desktop Chrome"],
    baseURL,
    headless: true,
    trace: "on-first-retry",
  },
  webServer: {
    // Prefer `start` over `dev` so e2e does not fight an existing `next dev` lock on this checkout.
    // Pass Firebase public env so the webpack build inlines FIREBASE RUM (same as Vercel).
    command: `npx next build --webpack && npx next start -p ${PORT} -H 127.0.0.1`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    env: Object.fromEntries(
      Object.entries({ ...process.env, ...firebaseEnv }).filter(
        (entry): entry is [string, string] => typeof entry[1] === "string",
      ),
    ),
  },
});
