import { accessSync, constants, mkdirSync } from "node:fs";
import path from "node:path";

/** Local Project Agent Store media root (writable on the mini; not on GitHub Actions). */
const STORE_MEDIA =
  "/Users/anton/Library/Application Support/Cursor/AgentStores/cursor_agent_stores/bc-cd6a0407-b373-4644-b00c-4b0f0b1e57ca/files/media";

/**
 * Screenshot directory for e2e.
 * Prefer the Agent Store media folder locally; fall back under `test-results/` in CI.
 */
export function screenshotDir(subdir: string): string {
  const preferred = path.join(STORE_MEDIA, subdir);
  if (!process.env.CI) {
    try {
      mkdirSync(preferred, { recursive: true });
      accessSync(preferred, constants.W_OK);
      return preferred;
    } catch {
      // fall through to repo-local path
    }
  }
  const fallback = path.join(process.cwd(), "test-results", "screenshots", subdir);
  mkdirSync(fallback, { recursive: true });
  return fallback;
}
