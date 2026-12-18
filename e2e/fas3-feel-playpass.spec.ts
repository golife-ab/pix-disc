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
  seats: Array<{ uid: string | null; name: string; empty: boolean; ready: boolean; you: boolean }>;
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
  __pix?: { e2eOnlineSnap: () => OnlineE2e; mode: string;
    aim: number; playerX: number; playerY: number; discCm: { x: number; y: number };
    time: { now: number }; power: number; throwDisc(time: number): void;
    roundDone: boolean; atBoard(): boolean; scene: { isActive(key: string): boolean };
    registry: { get(key: string): { standings: import("../src/game/sim/round-results").Standing[] } }; };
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
  await page.keyboard.press("d", { delay: 500 });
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

  test("lobby → room → nameplates → bag → throw", async ({ browser }) => {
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
    await tapKey(guest, "Enter");
    const codeField = guest.locator("input[name=roomCode]");
    await expect(codeField).toBeFocused();
    await codeField.pressSequentially(code.toLowerCase(), { delay: 40 });
    await expect(codeField).toHaveValue(code.toLowerCase());
    await codeField.press("Enter");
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
    expect((await readLobby(host)).screen).toBe("room");
    await tapKey(host, "r");
    await expect.poll(async () => (await readLobby(guest)).seats.filter(s => s.ready).length).toBe(1);
    expect((await readLobby(guest)).screen).toBe("room");
    await focusGame(guest);
    await tapKey(guest, "r");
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
    expect((await readOnline(host)).sleeping).toBe(false);
    expect((await readOnline(host)).sceneActive).toBe(true);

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
    const replay = (page: Page) => page.evaluate(uid => {
      const scene = (window as unknown as { __pix: {
        lastThrows: Map<string, { height: number }>;
        group: { players: { id: string; lie: { x: number; y: number }; inFlight: boolean }[] };
      } }).__pix;
      const player = scene.group.players.find(p => p.id === uid)!;
      return { height: scene.lastThrows.get(uid)?.height, lie: player.lie, flying: player.inFlight };
    }, throwerUid);
    const local = await replay(thrower);
    expect(local.height).toBeLessThan(0);
    await expect.poll(() => replay(watcher), { timeout: 10000 }).toEqual(local);
    await shot(thrower, "10-after-throw.png");
    await shot(watcher, "11-watcher-after-throw.png");

    // The second player throws into the practice pond. The bank choice must
    // update both clients even when it arrives during the remote flight.
    await focusGame(watcher);
    await tapKey(watcher, "3");
    await tapKey(watcher, "Space");
    await tapKey(watcher, "Space");
    await watcher.evaluate(() => {
      const scene = (window as GameWindow).__pix!;
      if (scene.mode !== "power") throw new Error(scene.mode);
      scene.aim = 30;
      scene.power = 55;
      scene.throwDisc(scene.time.now);
    });
    const waterState = (page: Page) => page.evaluate(uid => {
      const scene = (window as unknown as { __pix: {
        waterBanks: Map<string, unknown>;
        group: { players: { id: string; lie: { x: number; y: number }; strokes: number }[] };
      } }).__pix;
      const player = scene.group.players.find(p => p.id === uid)!;
      return { pending: scene.waterBanks.has(uid), strokes: player.strokes, lie: player.lie };
    }, otherUid);
    await expect.poll(async () => (await waterState(watcher)).pending, { timeout: 10000 }).toBe(true);
    await tapKey(watcher, "1");
    await expect.poll(async () => (await waterState(watcher)).pending).toBe(false);
    const chosen = await waterState(watcher);
    expect(chosen.strokes).toBe(2);
    expect(chosen.lie.y).toBe(8999);
    await expect.poll(() => waterState(thrower), { timeout: 15000 }).toEqual(chosen);

    // Finish from a fixed ten metre lie, letting Firebase replay both putts.
    for (let i = 0; i < 2; i++) {
      const turn = (await readOnline(thrower)).turnPlayerId;
      const player = turn === otherUid ? watcher : thrower;
      await expect.poll(async () => (await readOnline(player)).turnPlayerId).toBe(turn);
      await focusGame(player);
      await player.evaluate(() => {
        const s = (window as GameWindow).__pix!;
        s.discCm = { x: 10000, y: 8000 };
        s.playerX = 10000;
        s.playerY = 8000;
      });
      await tapKey(player, "1");
      await tapKey(player, "Space");
      await tapKey(player, "Space");
      await player.evaluate(() => {
        const s = (window as GameWindow).__pix!;
        if (s.mode !== "power") throw new Error(s.mode);
        s.power = 58;
        s.throwDisc(s.time.now);
      });
      for (const page of [thrower, watcher]) {
        await expect.poll(async () => (await readOnline(page)).turnPlayerId, { timeout: 15000 }).not.toBe(turn);
      }
    }

    for (const page of [thrower, watcher]) {
      await page.waitForFunction(() => (window as GameWindow).__pix!.roundDone, null, { timeout: 10000 });
      await focusGame(page);
      await page.keyboard.down("ArrowRight");
      await page.waitForFunction(() => (window as GameWindow).__pix!.atBoard(), null, { timeout: 5000 });
      await page.keyboard.up("ArrowRight");
      await tapKey(page, "Space");
      await page.waitForFunction(() => (window as GameWindow).__pix!.scene.isActive("results"));
      const standings = await page.evaluate(() => (window as GameWindow).__pix!.registry.get("resultsLaunch").standings);
      expect(standings).toMatchObject([
        { id: throwerUid, rank: 1, total: 2, relative: "-1", prize: "GULD", you: page === thrower },
        { id: otherUid, rank: 2, total: 3, relative: "E", prize: "SILVER", you: page === watcher },
      ]);
      await shot(page, page === thrower ? "12-gold.png" : "13-silver.png");
    }

    expect(errors, `console/page errors: ${errors.join(" | ")}`).toEqual([]);
    await host.context().close();
    await guest.context().close();
  });
});
