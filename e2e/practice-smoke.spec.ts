import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { isBenignConsole, isBenignErrorText } from "./benignErrors";
import { screenshotDir } from "./screenshotDir";

const SCREENSHOT_DIR = screenshotDir("playwright-smoke");
const LOBBY_SHOT_DIR = screenshotDir("lobby-bag");
type PixScene = {
  mode: string;
  course: { id: string };
  obMark: { x: number; y: number } | null;
  hole: { strokes: number; complete: boolean };
  bag: { slot: number; holding: boolean; open: boolean };
  selectedDisc: { id: string };
  group: {
    activePlayerId: string;
    players: Array<{ id: string; name: string }>;
  };
};

type PixWindow = Window & { __pix?: PixScene };

async function waitForLobby(page: Page, screen: "home" | "room" | "play" = "home"): Promise<void> {
  await page.waitForFunction(expected => {
    type Lobby = { e2eSnap(): { screen: string; hydrating: boolean; confirming: boolean; inClubhouse: boolean } };
    const state = (window as unknown as { __lobby?: Lobby }).__lobby?.e2eSnap();
    return state?.screen === expected && !state.hydrating && !state.confirming &&
      state.inClubhouse === (expected === "room");
  }, screen, { timeout: 20_000 });
}

async function startPractice(page: Page): Promise<void> {
  await waitForLobby(page);
  await focusGame(page);
  await tapKey(page, "1");
  await waitForLobby(page, "play");
  await tapKey(page, "1");
  await waitForPix(page);
}

async function waitForPix(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const pix = (window as unknown as PixWindow).__pix;
    return Boolean(pix && pix.mode === "walk");
  });
}

async function readPix(page: Page): Promise<PixScene> {
  return page.evaluate(() => {
    const pix = (window as unknown as PixWindow).__pix;
    if (!pix) throw new Error("__pix saknas");
    return {
      mode: pix.mode,
      course: { id: pix.course.id },
      obMark: pix.obMark,
      hole: { strokes: pix.hole.strokes, complete: pix.hole.complete },
      bag: { slot: pix.bag.slot, holding: pix.bag.holding, open: pix.bag.open },
      selectedDisc: { id: pix.selectedDisc.id },
      group: {
        activePlayerId: pix.group.activePlayerId,
        players: pix.group.players.map((p) => ({ id: p.id, name: p.name })),
      },
    };
  });
}

/** Phaser JustDown needs the key held across at least one update frame. */
async function tapKey(page: Page, key: string, holdMs = 80): Promise<void> {
  await page.keyboard.down(key);
  await page.waitForTimeout(holdMs);
  await page.keyboard.up(key);
  await page.waitForTimeout(40);
}

async function tapView(page: Page, x: number, y: number): Promise<void> {
  const canvas = page.locator("canvas");
  const box = await canvas.boundingBox();
  if (!box) throw new Error("ingen canvas");
  await canvas.click({
    position: {
      x: (x + 0.5) * (box.width / 512),
      y: (y + 0.5) * (box.height / 288),
    },
    force: true,
  });
}

async function focusGame(page: Page): Promise<void> {
  await tapView(page, 16, 12);
  await page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    if (canvas) {
      canvas.tabIndex = 0;
      canvas.focus();
    }
  });
}

async function shot(page: Page, name: string): Promise<string> {
  const file = path.join(SCREENSHOT_DIR, name);
  await page.screenshot({ path: file, fullPage: true });
  return file;
}

test.describe("practice / Front9 smoke", () => {
  test("loads, throws, hot-seat H/T, Front9, no console errors", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => {
      const text = String(err);
      if (!isBenignErrorText(text)) errors.push(text);
    });
    page.on("console", (msg) => {
      if (msg.type() === "error" && !isBenignConsole(msg)) {
        errors.push(msg.text());
      }
    });

    await page.goto("/");
    await page.waitForSelector("canvas", { state: "visible" });
    await waitForLobby(page);
    await focusGame(page);
    await page.screenshot({ path: `${LOBBY_SHOT_DIR}/01-lobby-home.png`, fullPage: true });
    // Room shot via keys (canvas hit-tests drift when FIREBASE RUM is on).
    // 2 = SKAPA RUM (home: play/create/join)
    await tapKey(page, "2");
    await waitForLobby(page, "room");
    await page.screenshot({ path: `${LOBBY_SHOT_DIR}/02-lobby-room.png`, fullPage: true });
    await tapKey(page, "Escape");
    await startPractice(page);
    await focusGame(page);

    const loaded = await readPix(page);
    expect(loaded.mode).toBe("walk");
    expect(loaded.course.id).toBe("practice");
    expect(loaded.group.players.length).toBe(1);
    expect(loaded.bag.holding).toBe(true);
    expect(loaded.bag.open).toBe(false);
    expect(loaded.selectedDisc.id).toBe("fairway");
    const shotLoaded = await shot(page, "01-app-loaded.png");

    await tapView(page, 400, 30);
    expect((await readPix(page)).selectedDisc.id).toBe("fairway");
    expect((await readPix(page)).mode).toBe("walk");
    expect((await readPix(page)).bag.open).toBe(false);

    await tapKey(page, "1");
    await expect.poll(async () => (await readPix(page)).selectedDisc.id).toBe("putter");
    await tapKey(page, "3");
    await expect.poll(async () => (await readPix(page)).selectedDisc.id).toBe("fairway");

    await tapKey(page, "v");
    await expect.poll(async () => (await readPix(page)).mode).toBe("bag");
    expect((await readPix(page)).bag.open).toBe(true);
    await tapKey(page, "v");
    await expect.poll(async () => (await readPix(page)).mode).toBe("walk");
    expect((await readPix(page)).bag.open).toBe(false);

    await tapView(page, 100, 276);
    await expect.poll(async () => (await readPix(page)).mode).toBe("bag");
    await tapView(page, 100, 276);
    await expect.poll(async () => (await readPix(page)).mode).toBe("walk");

    await tapView(page, 24, 276);
    await expect.poll(async () => (await readPix(page)).mode).toBe("aim");
    await tapKey(page, "Escape");
    await expect.poll(async () => (await readPix(page)).mode).toBe("walk");

    // Väska while holding (tee): V opens menu, select putter
    await tapKey(page, "v");
    await expect.poll(async () => (await readPix(page)).mode).toBe("bag");
    const shotBagHold = await shot(page, "09-bag-holding.png");
    await page.screenshot({ path: `${LOBBY_SHOT_DIR}/03-bag-panel.png`, fullPage: true });
    await tapKey(page, "ArrowDown");
    await tapKey(page, "Enter");
    await expect.poll(async () => (await readPix(page)).mode).toBe("walk");
    const afterBagHold = await readPix(page);
    expect(afterBagHold.bag.holding).toBe(true);
    expect(afterBagHold.selectedDisc.id).toBe("putter");
    expect(afterBagHold.bag.slot).toBe(0);

    // Hot-seat before any strokes: H adds Gäst, T cycles active player
    await tapKey(page, "h");
    await expect.poll(async () => (await readPix(page)).group.players.length).toBe(2);
    const withGuest = await readPix(page);
    expect(withGuest.group.players.map((p) => p.name)).toEqual(
      expect.arrayContaining(["Gäst"]),
    );
    const firstActive = withGuest.group.activePlayerId;
    const shotHotseat = await shot(page, "02-hotseat-guest.png");

    await tapKey(page, "t");
    await expect
      .poll(async () => (await readPix(page)).group.activePlayerId)
      .not.toBe(firstActive);
    const afterSwitch = await readPix(page);
    expect(afterSwitch.group.activePlayerId).not.toBe(firstActive);
    const shotSwitch = await shot(page, "03-hotseat-switch.png");

    // Back to solo so throw path stays simple
    await tapKey(page, "h");
    await expect.poll(async () => (await readPix(page)).group.players.length).toBe(1);

    // Kastloop: Space → sikte → (väska under sikte) → Space → power → Space → fly
    await tapKey(page, "Space");
    await expect.poll(async () => (await readPix(page)).mode).toBe("aim");
    const shotAim = await shot(page, "04-aim.png");

    // Prefs: bag anytime except fly — V opens during aim and returns to aim
    await tapKey(page, "v");
    await expect.poll(async () => (await readPix(page)).mode).toBe("bag");
    expect((await readPix(page)).bag.open).toBe(true);
    await tapKey(page, "v");
    await expect.poll(async () => (await readPix(page)).mode).toBe("aim");
    expect((await readPix(page)).bag.open).toBe(false);

    await tapKey(page, "2");
    await expect.poll(async () => (await readPix(page)).selectedDisc.id).toBe("mid");
    await tapView(page, 140, 276);
    await expect.poll(async () => (await readPix(page)).mode).toBe("bag");
    await tapKey(page, "Enter");
    await expect.poll(async () => (await readPix(page)).mode).toBe("aim");
    expect((await readPix(page)).selectedDisc.id).toBe("mid");
    // Restore putter so empty-handed ArrowDown later still lands on mid
    await tapKey(page, "1");
    await expect.poll(async () => (await readPix(page)).selectedDisc.id).toBe("putter");

    await tapKey(page, "Space");
    await expect.poll(async () => (await readPix(page)).mode).toBe("power");

    await tapKey(page, "Space");
    await expect.poll(async () => (await readPix(page)).mode).toBe("fly");
    const shotFly = await shot(page, "05-throw-fly.png");

    await expect
      .poll(async () => (await readPix(page)).mode, { timeout: 15_000 })
      .toBe("walk");
    const afterLie = await readPix(page);
    expect(afterLie.hole.strokes).toBeGreaterThanOrEqual(1);
    expect(afterLie.bag.holding).toBe(false);
    const shotLie = await shot(page, "06-after-lie.png");

    // Väska empty-handed (disc on ground): V still swaps into hand.
    // Auto-suggest may pre-select fairway/mid after the lie — pick mid with 2, not ArrowDown from putter.
    await tapKey(page, "v");
    await expect.poll(async () => (await readPix(page)).mode).toBe("bag");
    const shotBagEmpty = await shot(page, "10-bag-empty.png");
    await tapKey(page, "2");
    await tapKey(page, "Enter");
    await expect.poll(async () => (await readPix(page)).mode).toBe("walk");
    const afterBagEmpty = await readPix(page);
    expect(afterBagEmpty.bag.holding).toBe(true);
    expect(afterBagEmpty.selectedDisc.id).toBe("mid");

    // Front9 via B
    await tapKey(page, "b");
    await waitForPix(page);
    const front9 = await readPix(page);
    expect(front9.course.id).toBe("jarva-front9");
    const shotFront9 = await shot(page, "07-front9.png");

    // Optional OB probe on practice: hard throw toward +x OB line
    await tapKey(page, "o");
    await waitForPix(page);
    await focusGame(page);
    await tapKey(page, "Space");
    await expect.poll(async () => (await readPix(page)).mode).toBe("aim");
    await tapKey(page, "Space");
    await expect.poll(async () => (await readPix(page)).mode).toBe("power");
    await page.waitForTimeout(700);
    await tapKey(page, "Space");
    await expect
      .poll(async () => (await readPix(page)).mode, { timeout: 15_000 })
      .toBe("walk");
    const afterObProbe = await readPix(page);
    const shotOb = await shot(page, "08-ob-or-lie.png");

    expect(errors, `console/page errors: ${errors.join(" | ")}`).toEqual([]);

    expect(shotLoaded).toContain("01-app-loaded.png");
    expect(shotHotseat).toContain("02-hotseat-guest.png");
    expect(shotSwitch).toContain("03-hotseat-switch.png");
    expect(shotAim).toContain("04-aim.png");
    expect(shotFly).toContain("05-throw-fly.png");
    expect(shotLie).toContain("06-after-lie.png");
    expect(shotFront9).toContain("07-front9.png");
    expect(shotOb).toContain("08-ob-or-lie.png");
    expect(shotBagHold).toContain("09-bag-holding.png");
    expect(shotBagEmpty).toContain("10-bag-empty.png");
    void afterObProbe.obMark;
  });
});
