import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { screenshotDir } from "./screenshotDir";

const SCREENSHOT_DIR = screenshotDir("wind-wooded");

type PixWindow = Window & {
  __pix?: {
    mode: string;
    course: { id: string; wind?: { x: number; y: number } };
    map: { terrain: { visible: boolean } };
  };
};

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

async function tapKey(page: Page, key: string, holdMs = 80): Promise<void> {
  await page.keyboard.down(key);
  await page.waitForTimeout(holdMs);
  await page.keyboard.up(key);
  await page.waitForTimeout(40);
}

test("Front9 har vind och kartan går att öppna med Q", async ({ page }) => {
  await page.goto("/");
  await page.waitForSelector("canvas", { state: "visible" });
  await waitForLobby(page);
  await page.locator("canvas").click({ force: true });
  await tapKey(page, "1");
  await tapKey(page, "2");
  await waitForPix(page);

  const front9 = await page.evaluate(() => {
    const pix = (window as unknown as PixWindow).__pix;
    if (!pix) throw new Error("__pix saknas");
    return { id: pix.course.id, wind: pix.course.wind ?? { x: 0, y: 0 } };
  });
  expect(front9.id).toBe("jarva-front9");
  expect(Math.hypot(front9.wind.x, front9.wind.y)).toBeGreaterThan(0);
  await page.locator("canvas").screenshot({ path: path.join(SCREENSHOT_DIR, "01-front9-hud.png") });

  await tapKey(page, "q");
  await expect
    .poll(async () =>
      page.evaluate(() => Boolean((window as unknown as PixWindow).__pix?.map.terrain.visible)),
    )
    .toBe(true);
  await page.locator("canvas").screenshot({ path: path.join(SCREENSHOT_DIR, "02-front9-map.png") });
});
