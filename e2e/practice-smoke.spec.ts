import { expect, test, type ConsoleMessage, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";

/** Project Agent Store media folder (absolute). */
const SCREENSHOT_DIR =
  "/Users/anton/Library/Application Support/Cursor/AgentStores/cursor_agent_stores/bc-cd6a0407-b373-4644-b00c-4b0f0b1e57ca/files/media/playwright-smoke";

type PixScene = {
  mode: string;
  course: { id: string };
  obMark: { x: number; y: number } | null;
  hole: { strokes: number; complete: boolean };
};

async function waitForPix(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const pix = (window as unknown as { __pix?: PixScene }).__pix;
    return Boolean(pix && pix.mode === "walk");
  });
}

async function readPix(page: Page): Promise<PixScene> {
  return page.evaluate(() => {
    const pix = (window as unknown as { __pix?: PixScene }).__pix;
    if (!pix) throw new Error("__pix saknas");
    return {
      mode: pix.mode,
      course: { id: pix.course.id },
      obMark: pix.obMark,
      hole: { strokes: pix.hole.strokes, complete: pix.hole.complete },
    };
  });
}

async function shot(page: Page, name: string): Promise<string> {
  mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const file = path.join(SCREENSHOT_DIR, name);
  await page.screenshot({ path: file, fullPage: true });
  return file;
}

function isBenignConsole(msg: ConsoleMessage): boolean {
  const text = msg.text();
  // Next/React/HMR noise in dev; Phaser occasionally logs WebGL info.
  if (msg.type() === "warning") return true;
  if (text.includes("Download the React DevTools")) return true;
  if (text.includes("[HMR]")) return true;
  if (text.includes("[Fast Refresh]")) return true;
  if (text.includes("webpack-hmr")) return true;
  return false;
}

test.describe("practice / Front9 smoke", () => {
  test("loads, throws, and stays clean on first lie", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(String(err)));
    page.on("console", (msg) => {
      if (msg.type() === "error" && !isBenignConsole(msg)) {
        errors.push(msg.text());
      }
    });

    await page.goto("/");
    await page.waitForSelector("canvas", { state: "visible" });
    await waitForPix(page);
    await page.locator("canvas").click();

    const loaded = await readPix(page);
    expect(loaded.mode).toBe("walk");
    expect(loaded.course.id).toBe("practice");
    const shotLoaded = await shot(page, "01-app-loaded.png");

    // Kastloop: Space → sikte → Space → power → Space → fly
    await page.keyboard.press("Space");
    await expect.poll(async () => (await readPix(page)).mode).toBe("aim");
    const shotAim = await shot(page, "02-aim.png");

    await page.keyboard.press("Space");
    await expect.poll(async () => (await readPix(page)).mode).toBe("power");

    await page.keyboard.press("Space");
    await expect.poll(async () => (await readPix(page)).mode).toBe("fly");
    const shotFly = await shot(page, "03-throw-fly.png");

    await expect
      .poll(async () => (await readPix(page)).mode, { timeout: 15_000 })
      .toBe("walk");
    const afterLie = await readPix(page);
    expect(afterLie.hole.strokes).toBeGreaterThanOrEqual(1);
    const shotLie = await shot(page, "04-after-lie.png");

    // Front9 via B (documenterat i PracticeScene)
    await page.keyboard.press("b");
    await waitForPix(page);
    const front9 = await readPix(page);
    expect(front9.course.id).toBe("jarva-front9");
    const shotFront9 = await shot(page, "05-front9.png");

    // Optional OB probe on practice: hard throw toward +x OB line
    await page.keyboard.press("o");
    await waitForPix(page);
    await page.locator("canvas").click();
    await page.keyboard.press("Space");
    await expect.poll(async () => (await readPix(page)).mode).toBe("aim");
    // Aim roughly along +x (default aim may already face basket/+x)
    await page.keyboard.press("Space");
    await expect.poll(async () => (await readPix(page)).mode).toBe("power");
    // Wait near peak power (~0.75s into 1.5s triangle)
    await page.waitForTimeout(700);
    await page.keyboard.press("Space");
    await expect
      .poll(async () => (await readPix(page)).mode, { timeout: 15_000 })
      .toBe("walk");
    const afterObProbe = await readPix(page);
    const shotOb = await shot(page, "06-ob-or-lie.png");

    expect(errors, `console/page errors: ${errors.join(" | ")}`).toEqual([]);

    // Touch paths so the report can list them; existence asserted by screenshot write.
    expect(shotLoaded).toContain("01-app-loaded.png");
    expect(shotAim).toContain("02-aim.png");
    expect(shotFly).toContain("03-throw-fly.png");
    expect(shotLie).toContain("04-after-lie.png");
    expect(shotFront9).toContain("05-front9.png");
    expect(shotOb).toContain("06-ob-or-lie.png");
    // Soft note for OB (not required to hit)
    void afterObProbe.obMark;
  });
});
