import { mkdirSync } from "node:fs";
import path from "node:path";

/**
 * Screenshot directory for e2e.
 *
 * Defaults to `test-results/screenshots/<subdir>` inside the repo (git-ignored).
 * Set `PIXDISC_SCREENSHOT_DIR` to write somewhere else; relative values are
 * resolved from the repo root.
 */
export function screenshotDir(subdir: string): string {
  const configured = process.env.PIXDISC_SCREENSHOT_DIR?.trim();
  const root = configured
    ? path.resolve(process.cwd(), configured)
    : path.join(process.cwd(), "test-results", "screenshots");
  const dir = path.join(root, subdir);
  mkdirSync(dir, { recursive: true });
  return dir;
}
