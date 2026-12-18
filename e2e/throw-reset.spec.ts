import { expect, test, type Page } from "@playwright/test";

type Scene = {
  mode: string;
  hyzer: number;
  nose: number;
  layout: { basket: { x: number; y: number } };
  pxPerMeter: number;
  playerX: number;
  playerY: number;
  discCm: { x: number; y: number };
  selectedDisc: { id: string };
};

type GameWindow = Window & { __pix: Scene };

async function tap(page: Page, key: string, delay = 90) {
  await page.keyboard.press(key, { delay });
}

async function mode(page: Page, target: string) {
  await page.waitForFunction(value => (window as unknown as GameWindow).__pix?.mode === value, target);
}

function angles(page: Page) {
  return page.evaluate(() => {
    const { hyzer, nose } = (window as unknown as GameWindow).__pix;
    return { hyzer, nose };
  });
}

test("nytt kast börjar plant efter både hyzer och anhyzer, även vid putt", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => {
    const lobby = (window as Window & { __lobby?: { hydrating: boolean } }).__lobby;
    return lobby && !lobby.hydrating;
  });
  await tap(page, "1");
  await tap(page, "1");
  await mode(page, "walk");

  for (const sign of [1, -1]) {
    // Putter från tee når inte korgen. Andra kastet är en putt med avsiktlig sidomiss.
    await tap(page, "1");
    await tap(page, "Space");
    await mode(page, "aim");
    expect(await page.evaluate(() => (window as unknown as GameWindow).__pix.selectedDisc.id)).toBe("putter");
    expect(await angles(page)).toEqual({ hyzer: 0, nose: 0 });
    if (sign < 0) await tap(page, "ArrowLeft", 350);
    await tap(page, sign > 0 ? "ArrowUp" : "ArrowDown", 200);
    await tap(page, sign > 0 ? "w" : "s", 200);
    await tap(page, "Space");
    await mode(page, "power");
    const adjusted = await angles(page);
    expect(adjusted.hyzer * sign).toBeGreaterThan(0);
    expect(adjusted.nose * sign).toBeGreaterThan(0);
    await tap(page, "Space");
    await mode(page, "fly");
    await mode(page, "walk");

    // Hoppa över promenaden och sätt nästa läge åtta meter från korgen.
    await page.evaluate(() => {
      const scene = (window as unknown as GameWindow).__pix;
      const { x, y } = scene.layout.basket;
      scene.playerX = Math.round(x * 100 / scene.pxPerMeter) - 800;
      scene.playerY = Math.round(y * 100 / scene.pxPerMeter);
      scene.discCm = { x: scene.playerX, y: scene.playerY };
    });
  }

  await tap(page, "Space");
  await mode(page, "aim");
  expect(await angles(page)).toEqual({ hyzer: 0, nose: 0 });
});
