import { expect, test, type Page } from "@playwright/test";
import path from "node:path";
import { isBenignConsole, isBenignErrorText } from "./benignErrors";
import { screenshotDir } from "./screenshotDir";

const SCREENSHOT_DIR = screenshotDir("fas3-smoke");

type LobbySnap = {
  screen: string;
  joinCode: string;
  joinError: string | null;
  roomCode: string | null;
  accountOpen: boolean;
};

type PixSnap = {
  mode: string;
  bag: { open: boolean; holding: boolean; slot: number };
  selectedDisc: { id: string };
  hole: { strokes: number };
  discCm: { x: number; y: number };
  player: { x: number; y: number };
  profile: { hair: number; shirt: number };
};

type PixScene = {
  mode: string;
  bag: { open: boolean; holding: boolean; slot: number };
  selectedDisc: { id: string };
  hole: { strokes: number };
  discCm: { x: number; y: number };
  playerX: number;
  playerY: number;
  profile: { hair: number; shirt: number };
};

type LobbyScene = {
  skills: { open: boolean };
  scene: { get(id: string): { skills: { open: boolean }; padReady: boolean } };
  accountOpen: boolean;
  state: {
    screen: string;
    joinCode: string;
    playerUid: string;
    joinError: string | null;
    room: { code: string } | null;
  };
};

type GameWindow = Window & {
  __lobby?: LobbyScene;
  __pix?: PixScene;
};

async function waitForLobby(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const lobby = (window as unknown as GameWindow).__lobby;
    return Boolean(lobby) && (lobby as { hydrating?: boolean }).hydrating !== true;
  });
}

async function waitForPix(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const pix = (window as unknown as GameWindow).__pix;
    return Boolean(pix && pix.mode === "walk");
  });
}

async function readLobby(page: Page): Promise<LobbySnap> {
  return page.evaluate(() => {
    const lobby = (window as unknown as GameWindow).__lobby;
    if (!lobby) throw new Error("__lobby saknas");
    return {
      screen: lobby.state.screen,
      joinCode: lobby.state.joinCode,
      joinError: lobby.state.joinError,
      roomCode: lobby.state.room?.code ?? null,
      accountOpen: lobby.accountOpen,
    };
  });
}

async function readPix(page: Page): Promise<PixSnap> {
  return page.evaluate(() => {
    const pix = (window as unknown as GameWindow).__pix;
    if (!pix) throw new Error("__pix saknas");
    return {
      mode: pix.mode,
      bag: { open: pix.bag.open, holding: pix.bag.holding, slot: pix.bag.slot },
      selectedDisc: { id: pix.selectedDisc.id },
      hole: { strokes: pix.hole.strokes },
      discCm: { x: pix.discCm.x, y: pix.discCm.y },
      player: { x: pix.playerX, y: pix.playerY },
      profile: { hair: pix.profile.hair, shirt: pix.profile.shirt },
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

async function startPractice(page: Page): Promise<void> {
  await waitForLobby(page);
  await focusGame(page);
  // 1 = SPELA BANA → 1 = ÖVNING (more reliable than canvas hit-test under scaled canvas)
  await tapKey(page, "1");
  await page.waitForTimeout(80);
  await tapKey(page, "1");
  await waitForPix(page);
  await focusGame(page);
}

async function setPlayerAt(page: Page, x: number, y: number): Promise<void> {
  await page.evaluate(
    ({ x, y }) => {
      const pix = (window as unknown as GameWindow).__pix;
      if (!pix) throw new Error("__pix saknas");
      pix.playerX = x;
      pix.playerY = y;
    },
    { x, y },
  );
}

async function shot(page: Page, name: string): Promise<string> {
  const file = path.join(SCREENSHOT_DIR, name);
  await page.screenshot({ path: file, fullPage: true });
  return file;
}

test.describe("Fas 3 smoke expansion", () => {
  test("lobby codes: GÅ MED type/erase, SKAPA RUM shows code", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => {
      const text = String(err);
      if (!isBenignErrorText(text)) errors.push(text);
    });
    page.on("console", (msg) => {
      if (msg.type() === "error" && !isBenignConsole(msg)) errors.push(msg.text());
    });

    await page.goto("/");
    await page.waitForSelector("canvas", { state: "visible" });
    await waitForLobby(page);
    await focusGame(page);
    await shot(page, "01-lobby-home.png");

    // The directory stays available without forcing code entry.
    await tapKey(page, "3");
    await expect.poll(async () => (await readLobby(page)).screen).toBe("join");
    expect((await readLobby(page)).joinCode).toBe("");
    await shot(page, "02-lobby-join.png");

    const playerOpen = () => page.evaluate(() => (window as GameWindow).__lobby!.skills.open);
    await tapKey(page, "p");
    await expect.poll(playerOpen).toBe(true);
    await tapKey(page, "Escape");
    await expect.poll(playerOpen).toBe(false);
    await tapView(page, 115, 114);
    const code = page.locator("input[name=roomCode]");
    await expect(code).toBeFocused();
    await code.pressSequentially("pnak123");
    await expect(code).toHaveValue("pnak123");
    await code.press("Enter");
    await expect(page.getByText("Ange fyra bokstäver", { exact: false })).toBeVisible();
    await code.selectText();
    await page.keyboard.insertText("prka");
    await code.press("ArrowLeft");
    await code.press("Backspace");
    await code.press("n");
    await expect(code).toHaveValue("prna");
    await expect(page.getByRole("alert").filter({ hasText: "Ange fyra" })).toHaveCount(0);
    await shot(page, "03-lobby-code-typed.png");
    await code.press("Escape");
    await expect(code).toBeHidden();
    expect((await readLobby(page)).screen).toBe("join");
    expect(await playerOpen()).toBe(false);

    await tapKey(page, "Escape");
    await expect.poll(async () => (await readLobby(page)).screen).toBe("home");

    // 2 = SKAPA RUM → host room with 4-letter code
    await tapKey(page, "2");
    await expect.poll(async () => (await readLobby(page)).screen).toBe("room");
    const room = await readLobby(page);
    expect(room.roomCode).toMatch(/^[A-HJ-NP-Z]{4}$/);
    await shot(page, "04-lobby-create-room.png");
    const roomState = () => page.evaluate(() => {
      const room = (window as GameWindow).__lobby!.scene.get("clubhouse");
      return { open: room.skills.open, ready: room.padReady };
    });
    const progressKey = await page.evaluate(() => {
      const lobby = (window as GameWindow).__lobby!;
      const key = "pixdisc.skills." + lobby.state.playerUid;
      localStorage.setItem(key, JSON.stringify({ xp: 25, distance: 0, accuracy: 0, control: 0 }));
      return key;
    });
    await tapKey(page, "p");
    await tapKey(page, "r");
    await tapView(page, 329, 274);
    await expect.poll(roomState).toEqual({ open: true, ready: false });
    await shot(page, "04-room-skills.png");
    await tapKey(page, "ArrowDown");
    await tapKey(page, "Enter");
    await tapKey(page, "Enter");
    expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)!), progressKey))
      .toEqual({ xp: 25, distance: 0, accuracy: 1, control: 0 });
    await tapKey(page, "Escape");
    await expect.poll(roomState).toEqual({ open: false, ready: false });
    await tapView(page, 57, 275);
    await expect.poll(roomState).toEqual({ open: true, ready: false });
    await tapKey(page, "p");
    await expect.poll(roomState).toEqual({ open: false, ready: false });

    await tapKey(page, "Escape");
    await expect.poll(async () => (await readLobby(page)).screen).toBe("home");
    expect(errors, `console/page errors: ${errors.join(" | ")}`).toEqual([]);
  });

  test("KONTO A opens panel; Esc closes; SPELA still works", async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("canvas", { state: "visible" });
    await waitForLobby(page);
    await focusGame(page);

    await tapKey(page, "a");
    await expect.poll(async () => (await readLobby(page)).accountOpen).toBe(true);
    await shot(page, "05-konto-panel.png");

    await tapKey(page, "Escape");
    await expect.poll(async () => (await readLobby(page)).accountOpen).toBe(false);

    // Button hit-test: KONTO beside NAMN (~256, 187) must not steal SPELA BANA (~256, 89)
    await tapView(page, 256, 187);
    await expect.poll(async () => (await readLobby(page)).accountOpen).toBe(true);
    await tapKey(page, "Escape");
    await expect.poll(async () => (await readLobby(page)).accountOpen).toBe(false);

    await startPractice(page);
    expect((await readPix(page)).mode).toBe("walk");
  });

  test("bag V toggles; clothes C opens; lie lock blocks away from marker", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => {
      const text = String(err);
      if (!isBenignErrorText(text)) errors.push(text);
    });
    page.on("console", (msg) => {
      if (msg.type() === "error" && !isBenignConsole(msg)) errors.push(msg.text());
    });

    await page.goto("/");
    await page.waitForSelector("canvas", { state: "visible" });
    await startPractice(page);

    // --- Bag V ---
    expect((await readPix(page)).bag.open).toBe(false);
    await tapKey(page, "v");
    await expect.poll(async () => (await readPix(page)).mode).toBe("bag");
    expect((await readPix(page)).bag.open).toBe(true);
    await shot(page, "06-bag-v.png");
    await tapKey(page, "v");
    await expect.poll(async () => (await readPix(page)).mode).toBe("walk");
    expect((await readPix(page)).bag.open).toBe(false);

    // --- Clothes C ---
    await tapKey(page, "c");
    await expect.poll(async () => (await readPix(page)).mode).toBe("clothes");
    await shot(page, "07-clothes-c.png");
    await tapKey(page, "ArrowDown");
    await tapKey(page, "ArrowRight");
    const afterClothes = await readPix(page);
    expect(afterClothes.profile.hair).toBeGreaterThanOrEqual(0);
    await tapKey(page, "Escape");
    await expect.poll(async () => (await readPix(page)).mode).toBe("walk");

    // --- Throw to establish a lie (bag open/close during aim first) ---
    await tapKey(page, "Space");
    await expect.poll(async () => (await readPix(page)).mode).toBe("aim");
    await tapKey(page, "v");
    await expect.poll(async () => (await readPix(page)).mode).toBe("bag");
    await tapKey(page, "v");
    await expect.poll(async () => (await readPix(page)).mode).toBe("aim");
    await tapKey(page, "Space");
    await expect.poll(async () => (await readPix(page)).mode).toBe("power");
    await tapKey(page, "Space");
    await expect.poll(async () => (await readPix(page)).mode).toBe("fly");
    await expect
      .poll(async () => (await readPix(page)).mode, { timeout: 15_000 })
      .toBe("walk");
    const afterLie = await readPix(page);
    expect(afterLie.hole.strokes).toBeGreaterThanOrEqual(1);
    await shot(page, "08-after-lie.png");

    // --- Lie lock: far from marker → Space stays walk ---
    await setPlayerAt(page, afterLie.discCm.x + 800, afterLie.discCm.y);
    await focusGame(page);
    await tapKey(page, "Space");
    await page.waitForTimeout(120);
    expect((await readPix(page)).mode).toBe("walk");
    await shot(page, "09-lie-blocked.png");

    // --- At marker → Space enters aim ---
    await setPlayerAt(page, afterLie.discCm.x, afterLie.discCm.y);
    await focusGame(page);
    await tapKey(page, "Space");
    await expect.poll(async () => (await readPix(page)).mode).toBe("aim");
    await shot(page, "10-lie-unlocked.png");
    await tapKey(page, "Escape");
    await expect.poll(async () => (await readPix(page)).mode).toBe("walk");

    expect(errors, `console/page errors: ${errors.join(" | ")}`).toEqual([]);
  });

  test("home shop stops at shelf and returns to menu", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => {
      const text = String(err);
      if (!isBenignErrorText(text)) errors.push(text);
    });
    page.on("console", (msg) => {
      if (msg.type() === "error" && !isBenignConsole(msg)) errors.push(msg.text());
    });

    await page.goto("/");
    await page.waitForSelector("canvas", { state: "visible" });
    await waitForLobby(page);
    await focusGame(page);
    const shop = () => page.evaluate(() => {
      const lobby = (window as unknown as { __lobby: {
        scene: { get(key: string): { playerY: number; inspectId: string | null }; isActive(key: string): boolean };
      } }).__lobby;
      const scene = lobby.scene.get("shop");
      return { active: lobby.scene.isActive("shop"), y: scene.playerY, inspect: scene.inspectId };
    });
    await tapKey(page, "k");
    await expect.poll(async () => (await shop()).active).toBe(true);
    await tapKey(page, "ArrowLeft", 860);
    await tapKey(page, "ArrowUp", 1100);
    expect((await shop()).y).toBe(206);
    await tapKey(page, "Space");
    expect((await shop()).inspect).toBeTruthy();
    await tapKey(page, "Escape");
    await tapKey(page, "Escape");
    await expect.poll(async () => (await shop()).active).toBe(false);
    await startPractice(page);
    expect(errors, `console/page errors: ${errors.join(" | ")}`).toEqual([]);
  });
});
