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
  scene: { isActive(key: string): boolean };
  atBoard(): boolean;
};


test("putt ger XP som kan fördelas en gång och behålls", async ({ page }, testInfo) => {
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
  await tap("Space");
  expect(await page.evaluate(() => (window as unknown as { __pix: Scene }).__pix.scene.isActive("practice"))).toBe(true);
  await page.keyboard.down("ArrowRight");
  await page.waitForFunction(() => (window as unknown as { __pix: Scene }).__pix.atBoard(), null, { timeout: 5000 });
  await page.keyboard.up("ArrowRight");
  await page.screenshot({ path: testInfo.outputPath("round-board.png") });
  await tap("Space");
  await page.waitForFunction(() => (window as unknown as { __pix: Scene }).__pix.scene.isActive("results"));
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

test("Front9 öppnar varje tee vid ankomst och avslutar rundan efter nian", async ({ page }) => {
  type Game = Window & { __pix: Scene & {
    holeIndex: number;
    layout: { basket: { x: number; y: number } };
    course: { holes: { tee: { x: number; y: number } }[] };
    pxPerMeter: number;
    hole: { complete: boolean; strokes: number };
    scorecard: { holes: unknown[] };
    hintLines(): string[];
  }};
  const tap = (key: string) => page.keyboard.press(key, { delay: 100 });
  await page.goto("/");
  await page.waitForFunction(() => (window as Window & { __lobby?: { hydrating: boolean } }).__lobby?.hydrating === false);
  await tap("1");
  await tap("2");
  await page.waitForFunction(() => (window as unknown as Game).__pix?.mode === "walk");
  for (let i = 0; i < 9; i++) {
    // Use real putts and the last five metres of each walk to isolate the transitions.
    await page.evaluate(() => {
      const s = (window as unknown as Game).__pix;
      const { x, y } = s.layout.basket;
      s.playerX = Math.round(x * 100 / s.pxPerMeter) - 1000;
      s.playerY = Math.round(y * 100 / s.pxPerMeter);
      s.discCm = { x: s.playerX, y: s.playerY };
    });
    await tap("1");
    await tap("Space");
    await tap("Space");
    await page.evaluate(() => {
      const s = (window as unknown as Game).__pix;
      if (s.mode !== "power") throw new Error(s.mode);
      s.power = 58;
      s.throwDisc(s.time.now);
    });
    await page.waitForFunction(() => (window as unknown as Game).__pix.hole.complete, null, { timeout: 5000 });
    if (i === 8) break;
    const hint = await page.evaluate(() => (window as unknown as Game).__pix.hintLines().join(" "));
    expect(hint).toContain(`TEE ${i + 2} `);
    expect(hint).toContain("+45 XP");
    await page.evaluate(() => {
      const s = (window as unknown as Game).__pix;
      const { x, y } = s.course.holes[s.holeIndex + 1]!.tee;
      s.playerX = Math.round(x * 100 / s.pxPerMeter) - 500;
      s.playerY = Math.round(y * 100 / s.pxPerMeter);
    });
    await page.keyboard.press("ArrowRight", { delay: 650 });
    expect(await page.evaluate(() => {
      const s = (window as unknown as Game).__pix;
      return [s.holeIndex, s.hole.strokes, s.scorecard.holes.length, s.mode];
    })).toEqual([i + 1, 0, i + 1, "walk"]);
    await tap("Space");
    expect(await page.evaluate(() => (window as unknown as Game).__pix.mode)).toBe("aim");
    await tap("Escape");
  }
  expect(await page.evaluate(() => (window as unknown as Game).__pix.roundDone)).toBe(true);
});
