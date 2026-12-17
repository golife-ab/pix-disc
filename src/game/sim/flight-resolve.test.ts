import { describe, expect, test } from "vitest";
import { FAIRWAY } from "@/content/discs";
import { simulateThrow } from "@/game/sim/flight";
import { resolveFlightRest } from "@/game/sim/flight-resolve";
import {
  createGroup,
  recordPlayerThrow,
  resolvePlayerThrow,
  turnPlayerId,
} from "@/game/sim/group";

describe("flight-resolve", () => {
  test("turn updates when remote disc stops (away order)", () => {
    const tee = { x: 0, y: 0 };
    const basket = { x: 0, y: 8000 };
    let group = createGroup(["Anton", "Kim"], tee, basket, 3, {
      playerIds: ["u1", "u2"],
    });
    expect(turnPlayerId(group)).toBe("u1");

    // u1 throws and lands short.
    group = recordPlayerThrow(group, "u1");
    const flight1 = simulateThrow({
      x: 0,
      y: 0,
      aimDegrees: 90,
      hyzer: 0,
      nose: 0,
      power: 40,
      disc: FAIRWAY,
      wind: { x: 0, y: 0 },
    });
    const rest1 = resolveFlightRest(group, "u1", flight1, tee, basket);
    group = rest1.group;
    expect(group.players[0]?.inFlight).toBe(false);
    expect(turnPlayerId(group)).toBe("u2");

    // u2 throws past u1 (further from basket → away).
    group = recordPlayerThrow(group, "u2");
    const flight2 = simulateThrow({
      x: 0,
      y: 0,
      aimDegrees: 90,
      hyzer: 0,
      nose: 0,
      power: 20,
      disc: FAIRWAY,
      wind: { x: 0, y: 0 },
    });
    const rest2 = resolveFlightRest(group, "u2", flight2, tee, basket);
    group = rest2.group;

    const d1 = Math.hypot(rest1.discCm.x - basket.x, rest1.discCm.y - basket.y);
    const d2 = Math.hypot(rest2.discCm.x - basket.x, rest2.discCm.y - basket.y);
    const away = turnPlayerId(group);
    if (d2 > d1) expect(away).toBe("u2");
    else if (d1 > d2) expect(away).toBe("u1");
    else expect(away === "u1" || away === "u2").toBe(true);
  });

  test("två kast i luften: tur och ligg uppdateras först när respektive disc stannat", () => {
    const tee = { x: 0, y: 0 };
    const basket = { x: 0, y: 8000 };
    let group = createGroup(["Anton", "Kim"], tee, basket, 3, {
      playerIds: ["u1", "u2"],
    });
    group = recordPlayerThrow(group, "u1");
    group = recordPlayerThrow(group, "u2");
    expect(group.players.every((player) => player.inFlight)).toBe(true);

    const flight1 = simulateThrow({
      x: 0,
      y: 0,
      aimDegrees: 90,
      hyzer: 0,
      nose: 0,
      power: 35,
      disc: FAIRWAY,
      wind: { x: 0, y: 0 },
    });
    const flight2 = simulateThrow({
      x: 0,
      y: 0,
      aimDegrees: 90,
      hyzer: 0,
      nose: 0,
      power: 55,
      disc: FAIRWAY,
      wind: { x: 0, y: 0 },
    });

    const rest1 = resolveFlightRest(group, "u1", flight1, tee, basket);
    group = rest1.group;
    expect(group.players.find((player) => player.id === "u1")?.inFlight).toBe(false);
    expect(group.players.find((player) => player.id === "u2")?.inFlight).toBe(true);

    const rest2 = resolveFlightRest(group, "u2", flight2, tee, basket);
    group = rest2.group;
    expect(group.players.every((player) => !player.inFlight)).toBe(true);
    expect(turnPlayerId(group)).toBeTruthy();
  });

  test("samma avstånd: lieEstablishedAt ger samma tur på alla klienter", () => {
    const tee = { x: 0, y: 0 };
    const basket = { x: 10000, y: 0 };
    const lie = { x: 5000, y: 0 };

    // Client A resolves u2 first (wall clock), client B resolves u1 first —
    // shared throw stamps still pick the earlier thrower for equal-distance away.
    let groupA = createGroup(["Anton", "Kim"], tee, basket, 4, { playerIds: ["u1", "u2"] });
    groupA = recordPlayerThrow(groupA, "u1");
    groupA = recordPlayerThrow(groupA, "u2");
    groupA = resolvePlayerThrow(groupA, "u2", lie, {
      lieEstablishedAt: "2026-12-17T22:00:02.000Z",
    });
    groupA = resolvePlayerThrow(groupA, "u1", lie, {
      lieEstablishedAt: "2026-12-17T22:00:01.000Z",
    });

    let groupB = createGroup(["Anton", "Kim"], tee, basket, 4, { playerIds: ["u1", "u2"] });
    groupB = recordPlayerThrow(groupB, "u1");
    groupB = recordPlayerThrow(groupB, "u2");
    groupB = resolvePlayerThrow(groupB, "u1", lie, {
      lieEstablishedAt: "2026-12-17T22:00:01.000Z",
    });
    groupB = resolvePlayerThrow(groupB, "u2", lie, {
      lieEstablishedAt: "2026-12-17T22:00:02.000Z",
    });

    expect(turnPlayerId(groupA)).toBe("u1");
    expect(turnPlayerId(groupB)).toBe("u1");
  });
});
