import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";

const SCREENSHOT_DIR =
  "/Users/anton/Library/Application Support/Cursor/AgentStores/cursor_agent_stores/bc-cd6a0407-b373-4644-b00c-4b0f0b1e57ca/files/media/hq-pixel-ui";

type PixWindow = Window & { __pix?: { mode: string } };

async function waitForLobby(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const lobby = (window as unknown as { __lobby?: { hydrating?: boolean } }).__lobby;
    return Boolean(lobby) && lobby?.hydrating !== true;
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

async function waitForPix(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const pix = (window as unknown as PixWindow).__pix;
    return Boolean(pix && pix.mode === "walk");
  });
}

async function tapKey(page: Page, key: string, holdMs = 80): Promise<void> {
  await page.keyboard.down(key);
  await page.waitForTimeout(holdMs);
  await page.keyboard.up(key);
  await page.waitForTimeout(40);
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
  await page.screenshot({ path: file, fullPage: true });
  return file;
}

test.describe("HQ pixel UI", () => {
  test("walk, bag, clothes, throw HUD", async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("canvas", { state: "visible" });
    await startPractice(page);
    await focusGame(page);

    const walk = await shot(page, "01-walk-hud.png");

    await tapKey(page, "v");
    await expect.poll(async () => page.evaluate(() => (window as unknown as PixWindow).__pix?.mode)).toBe(
      "bag",
    );
    const bag = await shot(page, "02-bag.png");
    await tapKey(page, "Escape");
    await expect.poll(async () => page.evaluate(() => (window as unknown as PixWindow).__pix?.mode)).toBe(
      "walk",
    );

    await tapKey(page, "c");
    await expect.poll(async () => page.evaluate(() => (window as unknown as PixWindow).__pix?.mode)).toBe(
      "clothes",
    );
    const clothes = await shot(page, "03-clothes.png");
    await tapKey(page, "Escape");
    await expect.poll(async () => page.evaluate(() => (window as unknown as PixWindow).__pix?.mode)).toBe(
      "walk",
    );

    await tapKey(page, "Space");
    await expect.poll(async () => page.evaluate(() => (window as unknown as PixWindow).__pix?.mode)).toBe(
      "aim",
    );
    const aim = await shot(page, "04-aim.png");

    await tapKey(page, "Space");
    await expect.poll(async () => page.evaluate(() => (window as unknown as PixWindow).__pix?.mode)).toBe(
      "power",
    );
    const power = await shot(page, "05-power.png");

    expect(walk).toContain("01-walk-hud.png");
    expect(bag).toContain("02-bag.png");
    expect(clothes).toContain("03-clothes.png");
    expect(aim).toContain("04-aim.png");
    expect(power).toContain("05-power.png");
  });
});
