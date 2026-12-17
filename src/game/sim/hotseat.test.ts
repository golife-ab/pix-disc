import { describe, expect, test } from "vitest";
import { createGroup, recordPlayerBasket, recordPlayerThrow, updateLie } from "@/game/sim/group";
import {
  canChangeGroupSize,
  cloneRuntime,
  createPlayerRuntime,
  holeStateFromPlayer,
  lieFromRuntime,
  namesFromGroup,
  recreateGroupAtTee,
  renameGroupPlayer,
  shouldAllowAdvance,
  toggleGuestNames,
} from "@/game/sim/hotseat";

const TEE = { x: 100, y: 200 };
const BASKET = { x: 9000, y: 200 };

describe("hotseat runtime", () => {
  test("createPlayerRuntime starts at tee", () => {
    const runtime = createPlayerRuntime(TEE);
    expect(runtime.discCm).toEqual(TEE);
    expect(runtime.previousLie).toEqual(TEE);
    expect(runtime.playerX).toBe(TEE.x);
    expect(runtime.playerY).toBe(TEE.y);
    expect(runtime.discInBasket).toBe(false);
    expect(runtime.obMark).toBeNull();
    expect(runtime.obRetrieved).toBe(true);
    expect(runtime.bagSlot).toBe(2);
    expect(runtime.holding).toBe(true);
  });

  test("cloneRuntime deep-copies mutable points", () => {
    const runtime = createPlayerRuntime(TEE);
    runtime.obMark = { x: 1, y: 2 };
    const cloned = cloneRuntime(runtime);
    expect(cloned).toEqual(runtime);
    expect(cloned.discCm).not.toBe(runtime.discCm);
    expect(cloned.obMark).not.toBe(runtime.obMark);
    cloned.discCm.x = 999;
    expect(runtime.discCm.x).toBe(TEE.x);
    expect(cloned.bagSlot).toBe(2);
    expect(cloned.holding).toBe(true);
  });

  test("lieFromRuntime follows disc", () => {
    const runtime = createPlayerRuntime(TEE);
    runtime.discCm = { x: 50, y: 60 };
    expect(lieFromRuntime(runtime)).toEqual({ x: 50, y: 60 });
  });

  test("holeStateFromPlayer speglar slag och klart", () => {
    expect(holeStateFromPlayer(4, true, 3)).toEqual({
      strokes: 4,
      complete: true,
      par: 3,
    });
  });
});

describe("hotseat advance och gäst", () => {
  test("shouldAllowAdvance följer canStartNextHole", () => {
    let group = createGroup(["Ada", "Bo"], TEE, BASKET, 3);
    expect(shouldAllowAdvance(group)).toBe(false);
    group = {
      ...group,
      players: group.players.map((player) => ({ ...player, complete: true })),
    };
    expect(shouldAllowAdvance(group)).toBe(true);
  });

  test("toggleGuestNames lägger till och tar bort Gäst", () => {
    expect(toggleGuestNames(["Ada"])).toEqual(["Ada", "Gäst"]);
    expect(toggleGuestNames(["Ada", "Gäst"])).toEqual(["Ada"]);
    expect(toggleGuestNames(["Ada", "Bo"])).toEqual(["Ada", "Bo"]);
    expect(toggleGuestNames(["Ada", "Bo", "Cia"])).toEqual(["Ada", "Bo", "Cia"]);
  });

  test("canChangeGroupSize bara före rundans första slag", () => {
    const fresh = createGroup(["Ada"], TEE, BASKET, 3);
    expect(canChangeGroupSize(0, fresh, 0)).toBe(true);
    expect(canChangeGroupSize(1, fresh, 0)).toBe(false);
    expect(canChangeGroupSize(0, fresh, 1)).toBe(false);
    const thrown = {
      ...fresh,
      players: [{ ...fresh.players[0]!, strokes: 1 }],
    };
    expect(canChangeGroupSize(0, thrown, 0)).toBe(false);
  });

  test("recreateGroupAtTee behåller aktiv plats via index", () => {
    const group = recreateGroupAtTee(["Ada", "Gäst"], TEE, BASKET, 3, "p1");
    expect(namesFromGroup(group)).toEqual(["Ada", "Gäst"]);
    expect(group.activePlayerId).toBe("p1");
    expect(group.players[0]!.lie).toEqual(TEE);
    expect(group.players[0]!.strokes).toBe(0);
    expect(group.players[0]!.complete).toBe(false);
  });

  test("recreateGroupAtTee tar tee-ordning från förra hålets slag", () => {
    let previous = createGroup(["Ada", "Bo"], TEE, BASKET, 3);
    previous = recordPlayerThrow(previous, "p0");
    previous = updateLie(previous, "p0", { x: 4000, y: 0 });
    previous = recordPlayerThrow(previous, "p0");
    previous = updateLie(previous, "p0", { x: 7000, y: 0 });
    previous = recordPlayerThrow(previous, "p0");
    previous = updateLie(previous, "p0", BASKET);
    previous = recordPlayerThrow(previous, "p1");
    previous = updateLie(previous, "p1", BASKET);
    previous = recordPlayerBasket(previous, "p0");
    previous = recordPlayerBasket(previous, "p1");
    const nextTee = { x: 200, y: 400 };
    const nextBasket = { x: 8000, y: 400 };
    const next = recreateGroupAtTee(["Ada", "Bo"], nextTee, nextBasket, 3, "p0", previous);
    expect(next.teeOrder).toEqual(["p1", "p0"]);
    expect(next.activePlayerId).toBe("p0");
    expect(next.players[0]!.lie).toEqual(nextTee);
    expect(next.basket).toEqual(nextBasket);
  });

  test("renameGroupPlayer byter bara vald id", () => {
    const group = createGroup(["Ada", "Bo"], TEE, BASKET, 3);
    const next = renameGroupPlayer(group, "p0", "Kim");
    expect(namesFromGroup(next)).toEqual(["Kim", "Bo"]);
    expect(next.activePlayerId).toBe(group.activePlayerId);
  });
});
