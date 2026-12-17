import { describe, expect, test } from "vitest";
import {
  AT_DISC_CM,
  beginThrowFromOb,
  canRetrieve,
  canThrowFrom,
  mustRetrieve,
  throwOrigin,
} from "@/game/sim/throwgate";

describe("kastgrind", () => {
  test("spelaren får kasta när hen står vid discen", () => {
    expect(canThrowFrom({ x: 0, y: 0 }, { x: 100, y: 0 })).toBe(true);
    expect(canThrowFrom({ x: 0, y: 0 }, { x: AT_DISC_CM, y: 0 })).toBe(true);
  });

  test("spelaren får inte kasta längre bort än 1,5 meter", () => {
    expect(canThrowFrom({ x: 0, y: 0 }, { x: AT_DISC_CM + 1, y: 0 })).toBe(false);
    expect(canThrowFrom({ x: 500, y: 500 }, { x: 0, y: 0 })).toBe(false);
  });

  test("kast origin är discen när inget OB finns", () => {
    const disc = { x: 1200, y: 300 };
    expect(throwOrigin(disc, null)).toBe(disc);
  });

  test("OB kast tar från markeringen där discen gick ut", () => {
    const disc = { x: 9000, y: 120 };
    const marker = { x: 5000, y: 118 };
    expect(throwOrigin(disc, marker)).toBe(marker);
  });

  test("OB stänger kastet tills discen är hämtad", () => {
    const player = { x: 5000, y: 118 };
    const disc = { x: 9000, y: 120 };
    const marker = { x: 5000, y: 118 };
    expect(mustRetrieve(marker, false)).toBe(true);
    expect(canThrowFrom(player, disc, marker, false)).toBe(false);
    expect(canRetrieve(player, disc, marker, false)).toBe(false);
    expect(canRetrieve(disc, disc, marker, false)).toBe(true);
  });

  test("efter hämtning kastas det från markeringen", () => {
    const marker = { x: 5000, y: 118 };
    const disc = { x: 9000, y: 120 };
    expect(canThrowFrom(marker, disc, marker, true)).toBe(true);
    expect(canThrowFrom({ x: 0, y: 0 }, disc, marker, true)).toBe(false);
    expect(canRetrieve(disc, disc, marker, true)).toBe(false);
  });

  test("när kastet från OB-markeringen startar rensas OB-läget genast", () => {
    const marker = { x: 5000, y: 118 };
    const disc = { x: 9000, y: 120 };
    const started = beginThrowFromOb(disc, marker);
    expect(started.origin).toBe(marker);
    expect(started.obCrossing).toBeNull();
    expect(started.retrieved).toBe(true);
    expect(mustRetrieve(started.obCrossing, started.retrieved)).toBe(false);
  });
});
