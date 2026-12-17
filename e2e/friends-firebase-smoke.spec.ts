import { expect, test, type Browser, type ConsoleMessage, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { isFirebaseConfigured, publicFirebaseEnv } from "../src/cloud/config";

/** Project Agent Store media folder (absolute). */
const SCREENSHOT_DIR =
  "/Users/anton/Library/Application Support/Cursor/AgentStores/cursor_agent_stores/bc-cd6a0407-b373-4644-b00c-4b0f0b1e57ca/files/media/friends-firebase-smoke";

type LobbyE2e = {
  networkLabel: string;
  backend: string;
  hydrating: boolean;
  screen: string;
  playerUid: string;
  playerName: string;
  joinCode: string;
  roomCode: string | null;
  roomNetwork: string | null;
  roomHost: boolean | null;
  roomStatus: string | null;
  seats: Array<{ uid: string | null; name: string; empty: boolean; you: boolean }>;
  joinError: string | null;
};

type OnlineE2e = {
  online: boolean;
  courseId: string;
  mode: string;
  youUid: string | null;
  roomCode: string | null;
  rosterIds: string[] | null;
  activePlayerId: string | null;
  remoteSeatUids: string[];
  remoteFlightCount: number;
  seenThrowCount: number;
  strokesByUid: Record<string, number>;
};

type GameWindow = Window & {
  __lobby?: { e2eSnap: () => LobbyE2e; hydrating?: boolean };
  __pix?: {
    e2eOnlineSnap: () => OnlineE2e;
    mode: string;
    playerX: number;
    playerY: number;
    discCm: { x: number; y: number };
  };
};

const firebaseReady = isFirebaseConfigured(publicFirebaseEnv());

async function waitForLobby(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const lobby = (window as unknown as GameWindow).__lobby;
    return Boolean(lobby) && lobby!.e2eSnap().hydrating !== true;
  });
}

async function waitForPix(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const pix = (window as unknown as GameWindow).__pix;
    return Boolean(pix && pix.mode === "walk" && pix.e2eOnlineSnap);
  });
}

async function readLobby(page: Page): Promise<LobbyE2e> {
  return page.evaluate(() => {
    const lobby = (window as unknown as GameWindow).__lobby;
    if (!lobby) throw new Error("__lobby saknas");
    return lobby.e2eSnap();
  });
}

async function readOnline(page: Page): Promise<OnlineE2e> {
  return page.evaluate(() => {
    const pix = (window as unknown as GameWindow).__pix;
    if (!pix?.e2eOnlineSnap) throw new Error("__pix.e2eOnlineSnap saknas");
    return pix.e2eOnlineSnap();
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

async function openFreshPage(browser: Browser): Promise<Page> {
  const context = await browser.newContext();
  const page = await context.newPage();
  return page;
}

async function shot(page: Page, name: string): Promise<string> {
  mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const file = path.join(SCREENSHOT_DIR, name);
  await page.screenshot({ path: file, fullPage: true });
  return file;
}

function isBenignConsole(msg: ConsoleMessage): boolean {
  const text = msg.text();
  if (msg.type() === "warning") return true;
  if (text.includes("Download the React DevTools")) return true;
  if (text.includes("[HMR]")) return true;
  if (text.includes("[Fast Refresh]")) return true;
  if (text.includes("webpack-hmr")) return true;
  // Firebase SDK may log transport noise in headless; keep hard failures only.
  if (text.includes("FirebaseError") || text.includes("@firebase/")) return true;
  return false;
}

async function throwOnce(page: Page): Promise<void> {
  await focusGame(page);
  // Ensure at lie (tee start already is).
  await tapKey(page, "Space");
  await expect.poll(async () => (await readOnline(page)).mode).toBe("aim");
  await tapKey(page, "Space");
  await expect.poll(async () => (await readOnline(page)).mode).toBe("power");
  await tapKey(page, "Space");
  await expect.poll(async () => (await readOnline(page)).mode).toBe("fly");
  await expect
    .poll(async () => (await readOnline(page)).mode, { timeout: 20_000 })
    .toBe("walk");
}

test.describe("Friends Firebase smoke (two browsers)", () => {
  test.skip(
    !firebaseReady,
    "NEXT_PUBLIC_FIREBASE_* missing — copy .env.example → .env.local (or set Vercel/CI env) for FIREBASE RUM",
  );

  test("host sees joiner, shared hole, avatars, synced throw", async ({ browser }) => {
    const errors: string[] = [];
    const host = await openFreshPage(browser);
    const guest = await openFreshPage(browser);
    for (const page of [host, guest]) {
      page.on("pageerror", (err) => errors.push(String(err)));
      page.on("console", (msg) => {
        if (msg.type() === "error" && !isBenignConsole(msg)) errors.push(msg.text());
      });
    }

    await host.goto("/");
    await host.waitForSelector("canvas", { state: "visible" });
    await waitForLobby(host);
    await focusGame(host);

    const hostLobby0 = await readLobby(host);
    expect(hostLobby0.networkLabel).toBe("FIREBASE RUM");
    expect(hostLobby0.backend).toBe("rtdb");
    await shot(host, "01-host-firebase-rum.png");

    // 3 = SKAPA RUM
    await tapKey(host, "3");
    await expect.poll(async () => (await readLobby(host)).screen).toBe("room");
    await expect
      .poll(async () => (await readLobby(host)).roomCode, { timeout: 20_000 })
      .toMatch(/^[A-HJ-NP-Z]{4}$/);
    const code = (await readLobby(host)).roomCode!;
    expect((await readLobby(host)).roomNetwork).toBe("rtdb");
    await shot(host, "02-host-room.png");

    await guest.goto("/");
    await guest.waitForSelector("canvas", { state: "visible" });
    await waitForLobby(guest);
    await focusGame(guest);
    expect((await readLobby(guest)).networkLabel).toBe("FIREBASE RUM");

    // 4 = GÅ MED → type code → Enter
    await tapKey(guest, "4");
    await expect.poll(async () => (await readLobby(guest)).screen).toBe("join");
    await guest.keyboard.type(code.toLowerCase(), { delay: 40 });
    await expect.poll(async () => (await readLobby(guest)).joinCode).toBe(code);
    await tapKey(guest, "Enter");
    await expect
      .poll(async () => (await readLobby(guest)).screen, { timeout: 20_000 })
      .toBe("room");
    expect((await readLobby(guest)).roomCode).toBe(code);
    await shot(guest, "03-guest-joined.png");

    // Host must see joiner seat (not empty).
    await expect
      .poll(async () => {
        const seats = (await readLobby(host)).seats;
        return seats.filter((s) => !s.empty).length;
      }, { timeout: 20_000 })
      .toBeGreaterThanOrEqual(2);
    const hostSeats = (await readLobby(host)).seats.filter((s) => !s.empty);
    expect(hostSeats.length).toBeGreaterThanOrEqual(2);
    await shot(host, "04-host-sees-joiner.png");

    // Host START (room cursor on start)
    await focusGame(host);
    await tapKey(host, "Enter");

    await waitForPix(host);
    await waitForPix(guest);
    await focusGame(host);
    await focusGame(guest);

    const hostOnline = await readOnline(host);
    const guestOnline = await readOnline(guest);
    expect(hostOnline.online).toBe(true);
    expect(guestOnline.online).toBe(true);
    expect(hostOnline.courseId).toBe(guestOnline.courseId);
    expect(hostOnline.roomCode).toBe(code);
    expect(guestOnline.roomCode).toBe(code);
    expect(hostOnline.rosterIds?.length ?? 0).toBeGreaterThanOrEqual(2);
    expect(guestOnline.rosterIds?.length ?? 0).toBeGreaterThanOrEqual(2);
    await shot(host, "05-host-on-course.png");
    await shot(guest, "06-guest-on-course.png");

    // Presence avatars: each sees the other seat.
    await expect
      .poll(async () => (await readOnline(host)).remoteSeatUids.length, { timeout: 20_000 })
      .toBeGreaterThanOrEqual(1);
    await expect
      .poll(async () => (await readOnline(guest)).remoteSeatUids.length, { timeout: 20_000 })
      .toBeGreaterThanOrEqual(1);
    const hostRemotes = (await readOnline(host)).remoteSeatUids;
    const guestRemotes = (await readOnline(guest)).remoteSeatUids;
    expect(hostRemotes).toContain(guestOnline.youUid);
    expect(guestRemotes).toContain(hostOnline.youUid);
    await shot(host, "07-host-sees-avatar.png");

    // Synced throw: active player throws; other sees throw / stroke update.
    const throwerIsHost = hostOnline.activePlayerId === hostOnline.youUid;
    const thrower = throwerIsHost ? host : guest;
    const watcher = throwerIsHost ? guest : host;
    const throwerUid = throwerIsHost ? hostOnline.youUid! : guestOnline.youUid!;

    const watcherBefore = await readOnline(watcher);
    await throwOnce(thrower);

    await expect
      .poll(async () => {
        const snap = await readOnline(watcher);
        const strokes = snap.strokesByUid[throwerUid] ?? 0;
        return (
          snap.seenThrowCount > watcherBefore.seenThrowCount ||
          snap.remoteFlightCount > 0 ||
          strokes > (watcherBefore.strokesByUid[throwerUid] ?? 0)
        );
      }, { timeout: 25_000 })
      .toBe(true);

    await expect
      .poll(async () => (await readOnline(watcher)).strokesByUid[throwerUid] ?? 0, {
        timeout: 25_000,
      })
      .toBeGreaterThan(watcherBefore.strokesByUid[throwerUid] ?? 0);

    await shot(watcher, "08-watcher-after-synced-throw.png");
    await shot(thrower, "09-thrower-after-throw.png");

    expect(errors, `console/page errors: ${errors.join(" | ")}`).toEqual([]);

    await host.context().close();
    await guest.context().close();
  });
});
