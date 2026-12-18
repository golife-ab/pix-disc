import { expect, test } from "@playwright/test";

type Scene = {
  mode: string;
  progress: { distance: number; xp: number };
  discCm: { x: number; y: number };
  playerX: number;
  playerY: number;
  power: number;
  throwDisc(time: number): void;
  time: { now: number };
  roundDone: boolean;
};


test("putt ger XP som kan fördelas en gång och behålls", async ({ page }) => {
  const tap = (key: string) => page.keyboard.press(key, { delay: 110 });
  async function lobby() {
    await page.goto("/");
    await page.waitForFunction(() => {
      const lobby = (window as Window & { __lobby?: { hydrating: boolean } }).__lobby;
      return lobby && !lobby.hydrating;
    });
  }
  async function practice() {
    await lobby();
    await tap("1");
    await tap("1");
    await page.waitForFunction(() => (window as unknown as { __pix: Scene }).__pix?.mode === "walk");
  }
  await practice();
  // Övningskorg på (440, 320), 4 px/m. Sätt ett läge tio meter från korgen.
  await page.evaluate(() => {
    const s = (window as unknown as { __pix: Scene }).__pix;
    s.discCm = { x: 10000, y: 8000 };
    s.playerX = s.discCm.x;
    s.playerY = s.discCm.y;
  });
  await tap("1");
  await tap("Space");
  await tap("Space");
  await page.evaluate(() => {
    const s = (window as unknown as { __pix: Scene }).__pix;
    if (s.mode !== "power") throw new Error(s.mode);
    s.power = 58;
    s.throwDisc(s.time.now);
  });
  await page.waitForFunction(() => (window as unknown as { __pix: Scene }).__pix.roundDone, null, { timeout: 8000 });
  await lobby();
  await tap("p");
  await tap("Enter");
  await tap("Escape");
  await practice();
  const stats = () => page.evaluate(() => (window as unknown as { __pix: Scene }).__pix.progress);
  expect((await stats()).xp).toBe(45);
  expect((await stats()).distance).toBe(1);
  await tap("p");
  await tap("Enter");
  await tap("Enter");
  expect((await stats()).distance).toBe(1);
  await practice();
  expect((await stats()).distance).toBe(1);
});
