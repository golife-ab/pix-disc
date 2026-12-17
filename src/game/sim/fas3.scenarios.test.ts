import { describe, expect, test } from "vitest";
import { JARVA_FRONT9, jarvaParTotal } from "@/content/courses/jarva-front9";
import {
  canStartNextHole,
  createGroup,
  recordPlayerBasket,
  recordPlayerThrow,
  turnPlayerId,
  updateLie,
} from "@/game/sim/group";

const TEE = { x: 0, y: 0 };
const BASKET = { x: 10000, y: 0 };

describe("Fas 3 scenarier", () => {
  test("turmarkering: närmare kast → tur byter; båda klara → null", () => {
    let state = createGroup(["Ada", "Bo"], TEE, BASKET, 3);
    // Båda på tee: lika avstånd → tidigare i ordningen (A)
    expect(turnPlayerId(state)).toBe("p0");

    // A kastar närmare korgen → tur blir B (längre kvar)
    state = recordPlayerThrow(state, "p0");
    state = updateLie(state, "p0", { x: 8000, y: 0 });
    expect(turnPlayerId(state)).toBe("p1");

    // B slutför → tur tillbaka till A
    state = recordPlayerThrow(state, "p1");
    state = updateLie(state, "p1", { x: 9000, y: 0 });
    state = recordPlayerBasket(state, "p1");
    expect(turnPlayerId(state)).toBe("p0");

    // A slutför → ingen tur kvar
    state = recordPlayerBasket(state, "p0");
    expect(turnPlayerId(state)).toBeNull();
  });

  test("hål-gate: nästa hål öppnar först när båda är klara", () => {
    let state = createGroup(["Ada", "Bo"], TEE, BASKET, 3);
    expect(canStartNextHole(state)).toBe(false);

    state = recordPlayerBasket(state, "p0");
    expect(canStartNextHole(state)).toBe(false);

    state = recordPlayerBasket(state, "p1");
    expect(canStartNextHole(state)).toBe(true);
  });

  test("kast låses inte: tur är B men A får fortfarande öka slag", () => {
    let state = createGroup(["Ada", "Bo"], TEE, BASKET, 3);
    state = updateLie(state, "p0", { x: 9000, y: 0 });
    state = updateLie(state, "p1", { x: 1000, y: 0 });
    expect(turnPlayerId(state)).toBe("p1");

    state = recordPlayerThrow(state, "p0");
    expect(state.players[0]!.strokes).toBe(1);
    expect(state.players[1]!.strokes).toBe(0);
    expect(turnPlayerId(state)).toBe("p1");
  });

  test("slag-tak via recordPlayerThrow: par 3 → complete vid par+4", () => {
    let state = createGroup(["Ada"], TEE, BASKET, 3);
    for (let i = 0; i < 6; i += 1) {
      state = recordPlayerThrow(state, "p0");
      state = updateLie(state, "p0", { x: 1000, y: 0 });
      expect(state.players[0]!.complete).toBe(false);
    }
    state = recordPlayerThrow(state, "p0");
    expect(state.players[0]!.strokes).toBe(7);
    expect(state.players[0]!.complete).toBe(true);
  });

  test("Front9-innehåll redo: 9×par 3, vatten, OB, totalPar", () => {
    expect(JARVA_FRONT9.holes).toHaveLength(9);
    expect(JARVA_FRONT9.holes.every((hole) => hole.par === 3)).toBe(true);
    expect(jarvaParTotal()).toBe(27);

    const withWater = JARVA_FRONT9.holes.filter((hole) => hole.water.length > 0);
    expect(withWater.length).toBeGreaterThanOrEqual(1);

    const withOb = JARVA_FRONT9.holes.filter((hole) => hole.obX != null);
    expect(withOb.length).toBeGreaterThanOrEqual(1);
    // Hål 2/3 har obX i data; hål 4 har vatten
    expect(JARVA_FRONT9.holes[1]!.obX).not.toBeNull();
    expect(JARVA_FRONT9.holes[2]!.obX).not.toBeNull();
    expect(JARVA_FRONT9.holes[3]!.water.length).toBeGreaterThan(0);
  });

  test("tre spelare: away börjar först när alla slagit ut", () => {
    let state = createGroup(["Ada", "Bo", "Cia"], TEE, BASKET, 3);
    state = recordPlayerThrow(state, "p0");
    state = updateLie(state, "p0", { x: 100, y: 0 });
    expect(turnPlayerId(state)).toBe("p1");
    state = recordPlayerThrow(state, "p1");
    state = updateLie(state, "p1", { x: 200, y: 0 });
    expect(turnPlayerId(state)).toBe("p2");
    state = recordPlayerThrow(state, "p2");
    state = updateLie(state, "p2", { x: 9000, y: 0 });
    expect(turnPlayerId(state)).toBe("p0");
  });

  test("multi-hål: createGroup med samma namn resetar till nästa tee/korg", () => {
    const names = ["Ada", "Bo"];
    const hole1 = JARVA_FRONT9.holes[0]!;
    const hole2 = JARVA_FRONT9.holes[1]!;

    let state = createGroup(names, hole1.tee, hole1.basket, hole1.par);
    state = recordPlayerThrow(state, "p0");
    state = updateLie(state, "p0", { x: hole1.basket.x - 10, y: hole1.basket.y });
    state = recordPlayerBasket(state, "p0");
    state = recordPlayerBasket(state, "p1");
    expect(canStartNextHole(state)).toBe(true);
    expect(state.players[0]!.strokes).toBe(1);

    // Nästa hål = ny grupp med samma namn, ny tee/korg/par
    state = createGroup(names, hole2.tee, hole2.basket, hole2.par);
    expect(state.players[0]).toMatchObject({
      name: "Ada",
      lie: hole2.tee,
      complete: false,
      strokes: 0,
    });
    expect(state.players[1]).toMatchObject({
      name: "Bo",
      lie: hole2.tee,
      complete: false,
      strokes: 0,
    });
    expect(state.basket).toEqual(hole2.basket);
    expect(state.par).toBe(hole2.par);
    expect(turnPlayerId(state)).toBe("p0");
    expect(canStartNextHole(state)).toBe(false);
  });
});
