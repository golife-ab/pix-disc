import { expect, test, type Browser, type Page } from "@playwright/test";
import path from "node:path";
import { isFirebaseConfigured, publicFirebaseEnv } from "../src/cloud/config";
import {
  assertFriendsFirebaseRum,
  assertFriendsRoomNetwork,
  friendsFirebaseMissingMessage,
  isFriendsCiGate,
} from "../src/cloud/friends-gate";
import { isBenignConsole, isBenignErrorText } from "./benignErrors";
import { screenshotDir } from "./screenshotDir";

/** Fresh feel shots for Fas 3 friends-ready judgment (tip play-pass). */
const SCREENSHOT_DIR = screenshotDir("fas3-feel-playpass");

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
  seats: Array<{ uid: string | null; name: string; empty: boolean; you: boolean }>;
};

type OnlineE2e = {
  online: boolean;
  courseId: string;
  mode: string;
  bagOpen: boolean;
  youUid: string | null;
  roomCode: string | null;
  rosterIds: string[] | null;
  activePlayerId: string | null;
  turnPlayerId: string | null;
  remoteSeatUids: string[];
  seenThrowCount: number;
  strokesByUid: Record<string, number>;
  sleeping: boolean;
  sceneActive: boolean;
};

type GameWindow = Window & {
  __lobby?: { e2eSnap: () => LobbyE2e };
  __pix?: { e2eOnlineSnap: () => OnlineE2e; mode: string };
};

const firebaseReady = isFirebaseConfigured(publicFirebaseEnv());
const missingFirebaseMsg = friendsFirebaseMissingMessage(firebaseReady);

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
  return (await browser.newContext()).newPage();
}

async function shot(page: Page, name: string): Promise<string> {
  const file = path.join(SCREENSHOT_DIR, name);
  await page.screenshot({ path: file, fullPage: true });
  return file;
}

async function throwOnce(page: Page): Promise<void> {
  await focusGame(page);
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

test.describe("Fas 3 feel play-pass (friends path)", () => {
  test.skip(!firebaseReady && !isFriendsCiGate(), missingFirebaseMsg ?? "Firebase missing");

  test("lobby → room → nameplates → bag → shop → throw", async ({ browser }) => {
    if (!firebaseReady) {
      throw new Error(missingFirebaseMsg ?? "Friends feel gate FAILED: Firebase missing");
    }

    const errors: string[] = [];
    const host = await openFreshPage(browser);
    const guest = await openFreshPage(browser);
    for (const page of [host, guest]) {
      page.on("pageerror", (err) => {
        const text = String(err);
        if (!isBenignErrorText(text)) errors.push(text);
      });
      page.on("console", (msg) => {
        if (msg.type() === "error" && !isBenignConsole(msg)) errors.push(msg.text());
      });
    }

    await host.goto("/");
    await host.waitForSelector("canvas", { state: "visible" });
    await waitForLobby(host);
    await focusGame(host);
    assertFriendsFirebaseRum((await readLobby(host)).networkLabel, "host");
    await shot(host, "01-lobby-home.png");

    await tapKey(host, "2");
    await expect.poll(async () => (await readLobby(host)).screen).toBe("room");
    await expect
      .poll(async () => (await readLobby(host)).roomCode, { timeout: 20_000 })
      .toMatch(/^[A-HJ-NP-Z]{4}$/);
    const code = (await readLobby(host)).roomCode!;
    assertFriendsRoomNetwork((await readLobby(host)).roomNetwork, "host-room");
    const hostName = (await readLobby(host)).playerName;
    expect(hostName).toMatch(/^Spelare-[A-Za-z0-9]{2,8}$/i);
    await shot(host, "02-host-room.png");

    await guest.goto("/");
    await guest.waitForSelector("canvas", { state: "visible" });
    await waitForLobby(guest);
    await focusGame(guest);
    assertFriendsFirebaseRum((await readLobby(guest)).networkLabel, "guest");
    await tapKey(guest, "3");
    await expect.poll(async () => (await readLobby(guest)).screen).toBe("join");
    await guest.keyboard.type(code.toLowerCase(), { delay: 40 });
    await expect.poll(async () => (await readLobby(guest)).joinCode).toBe(code);
    await tapKey(guest, "Enter");
    await expect
      .poll(async () => (await readLobby(guest)).screen, { timeout: 20_000 })
      .toBe("room");
    const guestName = (await readLobby(guest)).playerName;
    expect(guestName).toMatch(/^Spelare-[A-Za-z0-9]{2,8}$/i);
    expect(guestName.toUpperCase()).not.toBe(hostName.toUpperCase());
    await shot(guest, "03-guest-room.png");

    await expect
      .poll(async () => (await readLobby(host)).seats.filter((s) => !s.empty).length, {
        timeout: 20_000,
      })
      .toBeGreaterThanOrEqual(2);
    const filled = (await readLobby(host)).seats.filter((s) => !s.empty);
    const seatNames = filled.map((s) => s.name.toUpperCase());
    expect(new Set(seatNames).size).toBe(seatNames.length);
    expect(seatNames.every((n) => n !== "SPELARE" && !n.endsWith("SPELARE."))).toBe(true);
    await shot(host, "04-host-sees-joiner.png");

    await focusGame(host);
    await tapKey(host, "Enter");
    await waitForPix(host);
    await waitForPix(guest);
    await focusGame(host);
    await focusGame(guest);

    await expect
      .poll(async () => (await readOnline(host)).remoteSeatUids.length, { timeout: 20_000 })
      .toBeGreaterThanOrEqual(1);
    await expect
      .poll(async () => (await readOnline(guest)).remoteSeatUids.length, { timeout: 20_000 })
      .toBeGreaterThanOrEqual(1);
    await shot(host, "05-host-course-nameplates.png");
    await shot(guest, "06-guest-course-nameplates.png");

    await focusGame(host);
    await tapKey(host, "v");
    await expect.poll(async () => (await readOnline(host)).mode).toBe("bag");
    expect((await readOnline(host)).bagOpen).toBe(true);
    await shot(host, "07-bag-v.png");
    await tapKey(host, "v");
    await expect.poll(async () => (await readOnline(host)).mode).toBe("walk");

    await focusGame(host);
    await tapKey(host, "k");
    await expect.poll(async () => (await readOnline(host)).sleeping, { timeout: 10_000 }).toBe(true);
    await shot(host, "08-shop-density.png");
    await tapKey(host, "Escape");
    await expect
      .poll(async () => {
        const snap = await readOnline(host);
        return snap.mode === "walk" && !snap.sleeping && snap.sceneActive;
      }, { timeout: 10_000 })
      .toBe(true);
    await shot(host, "09-shop-return.png");

    const freshHost = await readOnline(host);
    const freshGuest = await readOnline(guest);
    const throwerIsHost = freshHost.activePlayerId === freshHost.youUid;
    const thrower = throwerIsHost ? host : guest;
    const watcher = throwerIsHost ? guest : host;
    const throwerUid = throwerIsHost ? freshHost.youUid! : freshGuest.youUid!;
    const otherUid = throwerIsHost ? freshGuest.youUid! : freshHost.youUid!;
    const watcherBefore = await readOnline(watcher);

    await throwOnce(thrower);
    await expect
      .poll(async () => (await readOnline(watcher)).strokesByUid[throwerUid] ?? 0, {
        timeout: 25_000,
      })
      .toBeGreaterThan(watcherBefore.strokesByUid[throwerUid] ?? 0);
    await expect
      .poll(async () => (await readOnline(thrower)).turnPlayerId, { timeout: 15_000 })
      .toBe(otherUid);
    await shot(thrower, "10-after-throw.png");
    await shot(watcher, "11-watcher-after-throw.png");

    expect(errors, `console/page errors: ${errors.join(" | ")}`).toEqual([]);
    await host.context().close();
    await guest.context().close();
  });
});
