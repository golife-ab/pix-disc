import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { clothesLayout } from "../src/profile/clothes";

const SCREENSHOT_DIR =
  "/Users/anton/Library/Application Support/Cursor/AgentStores/cursor_agent_stores/bc-cd6a0407-b373-4644-b00c-4b0f0b1e57ca/files/media/clothes";

type PixWindow = Window & { __pix?: { mode: string; profile: { hair: number; shirt: number } } };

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

async function readMode(page: Page): Promise<string> {
  return page.evaluate(() => {
    const pix = (window as unknown as PixWindow).__pix;
    if (!pix) throw new Error("__pix saknas");
    return pix.mode;
  });
}

async function tapKey(page: Page, key: string, holdMs = 80): Promise<void> {
  await page.keyboard.down(key);
  await page.waitForTimeout(holdMs);
  await page.keyboard.up(key);
  await page.waitForTimeout(40);
}

async function clickHud(page: Page, x: number, y: number): Promise<void> {
  const canvas = page.locator("canvas");
  const box = await canvas.boundingBox();
  if (!box) throw new Error("canvas saknar box");
  const zoom = box.width / 512;
  await canvas.click({ position: { x: x * zoom, y: y * zoom }, force: true });
}

async function shot(page: Page, name: string): Promise<string> {
  mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const file = path.join(SCREENSHOT_DIR, name);
  await page.screenshot({ path: file, fullPage: true });
  return file;
}

test.describe("klädmeny", () => {
  test("öppnas med C och med knappen C KLÄDER, rutor byter färg", async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("canvas", { state: "visible" });
    await startPractice(page);
    const canvas = page.locator("canvas");
    await canvas.click({ force: true });
    await shot(page, "00-walk-open-btn.png");

    const layout = clothesLayout();
    await tapKey(page, "c");
    await expect.poll(async () => readMode(page)).toBe("clothes");
    await shot(page, "01-clothes-key-c.png");

    await tapKey(page, "ArrowDown");
    await tapKey(page, "ArrowRight");
    await tapKey(page, "ArrowRight");
    const afterKeys = await page.evaluate(() => {
      const pix = (window as unknown as PixWindow).__pix;
      if (!pix) throw new Error("__pix saknas");
      return pix.profile;
    });
    expect(afterKeys.hair).toBe(2);
    await shot(page, "02-clothes-hair-keys.png");

    await tapKey(page, "Escape");
    await expect.poll(async () => readMode(page)).toBe("walk");

    await clickHud(page, layout.openBtn.x + layout.openBtn.w / 2, layout.openBtn.y + layout.openBtn.h / 2);
    await expect.poll(async () => readMode(page)).toBe("clothes");
    await shot(page, "03-clothes-button.png");

    const shirtRow = layout.rows[2]!;
    await clickHud(page, shirtRow.row.x + 40, shirtRow.row.y + 8);
    await clickHud(
      page,
      layout.swatches[6]!.rect.x + 5,
      layout.swatches[6]!.rect.y + 5,
    );
    const afterClick = await page.evaluate(() => {
      const pix = (window as unknown as PixWindow).__pix;
      if (!pix) throw new Error("__pix saknas");
      return pix.profile;
    });
    expect(afterClick.shirt).toBe(6);
    await shot(page, "04-clothes-shirt-click.png");

    await clickHud(page, layout.saveBtn.x + 8, layout.saveBtn.y + 6);
    await expect.poll(async () => readMode(page)).toBe("walk");
  });
});
