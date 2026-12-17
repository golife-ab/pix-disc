import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";

const SCREENSHOT_DIR =
  "/Users/anton/Library/Application Support/Cursor/AgentStores/cursor_agent_stores/bc-cd6a0407-b373-4644-b00c-4b0f0b1e57ca/files/media/sculta-world";

type PixWindow = Window & { __pix?: { mode: string; course: { id: string } } };

async function waitForLobby(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const lobby = (window as unknown as { __lobby?: { hydrating?: boolean } }).__lobby;
    return Boolean(lobby) && lobby?.hydrating !== true;
  });
}

async function waitForPix(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const pix = (window as unknown as PixWindow).__pix;
    return Boolean(pix && pix.mode === "walk");
  });
}

async function startPractice(page: Page): Promise<void> {
  await waitForLobby(page);
  const canvas = page.locator("canvas");
  const box = await canvas.boundingBox();
  if (!box) throw new Error("canvas saknar box");
  const zoom = box.width / 512;
  await canvas.click({ position: { x: 256 * zoom, y: 89 * zoom }, force: true });
  await waitForPix(page);
}

async function focusGame(page: Page): Promise<void> {
  await page.locator("canvas").click({ force: true });
  await page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    if (canvas) {
      canvas.tabIndex = 0;
      canvas.focus();
    }
  });
}

async function shot(page: Page, name: string): Promise<string> {
  mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const file = path.join(SCREENSHOT_DIR, name);
  await page.locator("canvas").screenshot({ path: file });
  return file;
}

test.describe("sculta world scenery", () => {
  test("practice grass/tree/water/basket and Front9", async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("canvas", { state: "visible" });
    await startPractice(page);
    await focusGame(page);

    const tee = await shot(page, "01-practice-tee.png");

    await page.keyboard.down("ArrowRight");
    await page.waitForTimeout(3200);
    await page.keyboard.up("ArrowRight");
    await page.waitForTimeout(80);
    const basket = await shot(page, "02-practice-basket.png");

    await page.keyboard.down("ArrowDown");
    await page.waitForTimeout(900);
    await page.keyboard.up("ArrowDown");
    await page.waitForTimeout(80);
    const water = await shot(page, "03-practice-water.png");

    await page.keyboard.down("b");
    await page.waitForTimeout(80);
    await page.keyboard.up("b");
    await waitForPix(page);
    const front9 = await shot(page, "04-front9.png");

    expect(tee).toContain("01-practice-tee.png");
    expect(basket).toContain("02-practice-basket.png");
    expect(water).toContain("03-practice-water.png");
    expect(front9).toContain("04-front9.png");
  });
});
